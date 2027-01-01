import { createFileRoute } from "@tanstack/react-router";
import { createPublicKey, verify as cryptoVerify } from "crypto";
import { splitListingSections } from "@/lib/sports-listing-format";
import { collectFixtureAttachments, isFixturePicturePost } from "@/lib/premier-league-fixture-cards";
import { afterResponse } from "@/lib/after-response.server";
import { isRugbyPassPost } from "@/lib/rugby-pass-import";
import { isCymruFixturePost, isScottishFixturePost } from "@/lib/football-fixture-target";

// Receives Discord interaction webhooks. We register a MESSAGE context-menu
// command ("Send to Sports Guide") on the user's own bot; right-clicking a
// listings post in their server sends the full message content here, and it
// is queued as one whole block (same as the paste flow).
//
// Security: every request's Ed25519 signature is verified against the app's
// public key before anything is processed (Discord requirement).

function discordPublicKey(hexKey: string) {
  // Ed25519 SPKI DER prefix + raw 32-byte key
  const der = Buffer.concat([
    Buffer.from("302a300506032b6570032100", "hex"),
    Buffer.from(hexKey, "hex"),
  ]);
  return createPublicKey({ key: der, format: "der", type: "spki" });
}

function verifyDiscordSignature(publicKeyHex: string, signature: string, timestamp: string, body: string): boolean {
  try {
    const key = discordPublicKey(publicKeyHex);
    return cryptoVerify(null, Buffer.from(timestamp + body), key, Buffer.from(signature, "hex"));
  } catch {
    return false;
  }
}

/** Pull text out of a message: plain content, forwarded snapshots, or embeds. */
function extractMessageText(message: any): string {
  if (!message) return "";
  const parts: string[] = [];

  const collect = (m: any) => {
    if (!m) return;
    if (typeof m.content === "string" && m.content.trim()) parts.push(m.content.trim());
    for (const e of m.embeds ?? []) {
      if (e?.title) parts.push(String(e.title).trim());
      if (e?.description) parts.push(String(e.description).trim());
      for (const f of e?.fields ?? []) {
        const chunk = [f?.name, f?.value].filter(Boolean).join("\n").trim();
        if (chunk) parts.push(chunk);
      }
      if (e?.footer?.text) parts.push(String(e.footer.text).trim());
    }
    // Forwarded messages carry their original content here
    for (const snap of m.message_snapshots ?? []) collect(snap?.message);
    if (m.referenced_message) collect(m.referenced_message);
  };

  collect(message);
  return parts.join("\n\n").trim();
}

/** First meaningful line of a post, used as the queue item's heading. */
function postHeading(text: string): string {
  const line = text
    .split("\n")
    .map((l) => l.replace(/[*_`#>]+/g, "").trim())
    .find((l) => l.replace(/[^A-Za-z0-9]/g, "").length > 1);
  return (line || "Discord listing").slice(0, 300);
}

/** Queues the chosen post and returns the private reply shown to the staff member. */
async function queuePost(interaction: any): Promise<string> {
    const targetId: string | undefined = interaction.data.target_id;
    const message = targetId ? interaction.data.resolved?.messages?.[targetId] : null;
    const text: string = extractMessageText(message);
    // A text listing with a logo attached (DAZN, Peacock) is an ordinary
    // listing for review, never a Premier League fixture picture.
    const fixtureAttachments = (isFixturePicturePost(text) || isRugbyPassPost(text) || isCymruFixturePost(text) || isScottishFixturePost(text)) ? collectFixtureAttachments(message) : [];
    const channelName: string | null = interaction.channel?.name ?? null;

    if (!text && !fixtureAttachments.length) {
      return "I couldn't read any text on that message. If it's an image or a bot card with no text, copy the listings and use Paste & Import instead.";
    }

    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const sourceRef = `discord:${targetId}`;

      const { data: existing } = await supabaseAdmin
        .from("discord_import_queue")
        .select("id,status,parsed_event")
        .eq("source_ref", sourceRef)
        .limit(1);
      if ((existing ?? []).length > 0) {
        if (!fixtureAttachments.length && isRugbyPassPost(text)) {
          const post = existing?.[0];
          if (!post) throw new Error("Rugby Pass post not found.");
          if (post.status === "imported") return "This Rugby Pass post is already imported — no duplicate created.";
          const { error: updateError } = await supabaseAdmin.from("discord_import_queue").update({ raw_text: text.slice(0, 50_000), parsed_event: { ...((post.parsed_event ?? {}) as Record<string, unknown>), raw: text.slice(0, 50_000) } }).eq("id", post.id).eq("status", "pending");
          if (updateError) throw new Error("The corrected Rugby Pass post could not be saved.");
          const { startRugbyPassPost } = await import("@/lib/rugby-pass-import.server");
          await startRugbyPassPost(post.id);
          return "Sending the listing straight to Rugby Pass. Any date or channel issue will appear in the review queue.";
        }
        if (fixtureAttachments.length && existing?.[0]?.status === "pending") {
          const { startDirectFixturePost } = await import("@/lib/premier-league-direct-import.server");
          await startDirectFixturePost(existing[0].id);
        }
        return fixtureAttachments.length
            ? existing?.[0]?.status === "imported"
              ? "This fixture picture is already in its league guide — no duplicate created."
              : "Sending fixture pictures straight to their matching Premier League, iFollow, EFL Trophy, National League TV, Rugby Pass, NFL Game Pass, NBA League Pass, NHL Center Ice, Cymru Football TV or Scotland Premier League Streams guides — no duplicate created."
            : "Already in the review queue — no duplicate created.";
      }

      // Never auto-split: every Discord post arrives as ONE pending import.
      // The admin decides whether to split it inside the importer.
      void splitListingSections;
      const blocks = [{ title: postHeading(text), raw: text.slice(0, 50_000) }];
      // A post with no date of its own is the next part of the dated post
      // sent just before it in the same channel.
      const { inheritedListingDate, CONTINUATION_WINDOW_MS } = await import("@/lib/listing-continuation-date");
      const { data: earlierPosts } = await supabaseAdmin
        .from("discord_import_queue")
        .select("raw_text")
        .eq("source", "discord")
        .eq("forwarded_from", channelName ? `#${channelName}` : "Discord")
        .gte("created_at", new Date(Date.now() - CONTINUATION_WINDOW_MS).toISOString())
        .order("created_at", { ascending: false })
        .limit(10);
      const carriedDate = inheritedListingDate(text, (earlierPosts ?? []).map((post) => String(post.raw_text ?? "")));
      const rows = blocks.map((block, index) => ({
        raw_text: block.raw.slice(0, 50_000),
        parsed_event: {
          title: block.title,
          time: null,
          date: carriedDate,
          channels: [],
          raw: block.raw.slice(0, 50_000),
          suggested_category: null,
          suggested_subcategory: null,
          ...(fixtureAttachments.length ? { fixture_attachments: fixtureAttachments } : {}),
        } as any,
        status: "pending",
        source: "discord",
        source_ref: blocks.length > 1 ? `${sourceRef}#${index + 1}` : sourceRef,
        forwarded_from: channelName ? `#${channelName}` : "Discord",
      }));
      const { data: insertedRows, error } = await supabaseAdmin
        .from("discord_import_queue")
        .insert(rows as any)
        .select("id");
      if (error) throw new Error(error.message);

      if (!fixtureAttachments.length && isRugbyPassPost(text)) {
        const id = insertedRows?.[0]?.id;
        if (!id) throw new Error("No Rugby Pass post was saved.");
        const { startRugbyPassPost } = await import("@/lib/rugby-pass-import.server");
        await startRugbyPassPost(id);
        return "Sending the listing straight to Rugby Pass. Any date or channel issue will appear in the review queue.";
      }

      if (fixtureAttachments.length) {
        const id = insertedRows?.[0]?.id;
        if (!id) throw new Error("No fixture post was saved.");
        const { startDirectFixturePost } = await import("@/lib/premier-league-direct-import.server");
        await startDirectFixturePost(id);
        return "Sending fixture pictures straight to their matching Premier League, iFollow, EFL Trophy, National League TV, Rugby Pass, NFL Game Pass, NBA League Pass, NHL Center Ice, Cymru Football TV or Scotland Premier League Streams guides. Include the match date in your picture or Discord caption; no manual import is needed.";
      }

      // Discord posts stay pending for manual review — nothing auto-publishes.
      return "✅ Added to the Sports Guide review queue.";
    } catch (e) {
      console.error("discord ingest failed:", e);
      return "Couldn't queue that post — try pasting it instead.";
    }
  }

/**
 * Discord drops a command that is not answered within three seconds
 * ("The application did not respond"). The reply is therefore acknowledged at
 * once and the queueing finishes afterwards, editing that private reply.
 */
const REPLY_LIMIT_MS = 20_000;
const SLOW_REPLY = "Your post is saved, but sending it to the guide is taking longer than usual. Use Send to Sports Guide on it again in a minute — no duplicate will be created.";
async function finishReply(interaction: any) {
  let content: string;
  // The host cancels this task about 30 seconds after the acknowledgement, which
  // would leave Discord on "thinking" forever, so a slow start still gets a reply.
  let timer: ReturnType<typeof setTimeout> | undefined;
  const slow = new Promise<string>((resolve) => { timer = setTimeout(() => resolve(SLOW_REPLY), REPLY_LIMIT_MS); });
  const began = Date.now();
  console.log("[discord] reply started");
  try { content = await Promise.race([queuePost(interaction), slow]); console.log(`[discord] reply ready in ${Date.now() - began}ms${content === SLOW_REPLY ? " (slow)" : ""}`); }
  catch (e) { console.error("discord ingest failed:", e); content = "Couldn't queue that post — try pasting it instead."; }
  finally { if (timer) clearTimeout(timer); }
  const reply = await fetch(`https://discord.com/api/v10/webhooks/${encodeURIComponent(interaction.application_id)}/${encodeURIComponent(interaction.token)}/messages/@original`, {
    method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ content }),
  });
  if (!reply.ok) console.error("discord reply edit failed:", reply.status);
}

export const Route = createFileRoute("/api/public/discord/interactions")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const publicKey = process.env.DISCORD_APP_PUBLIC_KEY?.trim();
        if (!publicKey) return new Response("Not configured", { status: 500 });

        const signature = request.headers.get("x-signature-ed25519") ?? "";
        const timestamp = request.headers.get("x-signature-timestamp") ?? "";
        const body = await request.text();

        if (!signature || !timestamp || !verifyDiscordSignature(publicKey, signature, timestamp, body)) {
          return new Response("Invalid request signature", { status: 401 });
        }

        const interaction = JSON.parse(body);

        // Discord endpoint verification ping
        if (interaction?.type === 1) {
          return Response.json({ type: 1 });
        }

        // Application command (our message context-menu command is type 2 with data.type 3)
        if (interaction?.type === 2 && interaction?.data?.type === 3) {
          if (interaction.application_id && interaction.token && afterResponse(request, () => finishReply(interaction))) {
            return Response.json({ type: 5, data: { flags: 64 } });
          }
          return Response.json({ type: 4, data: { content: await queuePost(interaction), flags: 64 } });
        }

        // Anything else: acknowledge so Discord doesn't retry
        return Response.json({ type: 1 });
      },
    },
  },
});
