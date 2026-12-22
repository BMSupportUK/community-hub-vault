import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader, setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { ManualCredential } from "@/lib/manual-credentials-schema";
import { portalCodeSchema, portalLoginCodeSchema } from "@/lib/customer-portal";
import { portalProfileCredentials } from "@/lib/portal-profile-credentials";
import { portalPinNeedsSetup } from "@/lib/portal-pin-setup";

const hex = (bytes: ArrayBuffer | Uint8Array) => Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
const hash = async (value: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
async function hashPin(pin: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 100_000 }, key, 256));
}

/** Public: email a 24-hour login code to the portal owner. */
export const requestPortalCode = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ code: portalCodeSchema }).strict().parse(input))
  .handler(async ({ data }) => {
    setResponseHeader("cache-control", "no-store");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const ip = getRequestHeader("cf-connecting-ip") || "shared-preview";
    const [{ data: ipOk }, { data: codeOk }] = await Promise.all([
      supabaseAdmin.rpc("manual_credentials_throttle", { p_key: `portal-ip:${await hash(ip)}`, p_limit: 20 }),
      supabaseAdmin.rpc("manual_credentials_throttle", { p_key: `portal-code:${data.code}`, p_limit: 5 }),
    ]);
    if (!ipOk || !codeOk) throw new Error("Too many requests. Please try again in an hour.");
    const portal = await findPortal(supabaseAdmin, data.code);
    if (!portal) return { sent: true };
    const { data: user } = await supabaseAdmin.auth.admin.getUserById(portal.user_id);
    const email = user.user?.email;
    if (!email || !user.user?.email_confirmed_at) return { sent: true };
    const { issuePortalCode } = await import("@/lib/customer-portal-code.server");
    await issuePortalCode(supabaseAdmin, portal.user_id, email);
    return { sent: true };
  });

/** Current or previous (yesterday's) portal code identifies the customer. */
async function findPortal(admin: any, code: string): Promise<{ user_id: string } | null> {
  const { data } = await admin.from("customer_portals").select("user_id").or(`code.eq.${code},previous_code.eq.${code}`).limit(1).maybeSingle();
  return data ?? null;
}

/** Public: verify the entered email code before creating a customer session. */
export const redeemPortalCode = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ code: portalCodeSchema, loginCode: portalLoginCodeSchema }).strict().parse(input))
  .handler(async ({ data }) => {
    setResponseHeader("cache-control", "no-store");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const portal = await findPortal(supabaseAdmin, data.code);
    const { verifyPortalCode } = await import("@/lib/customer-portal-code.server");
    const expiresAt = await verifyPortalCode(supabaseAdmin, portal?.user_id ?? null, data.loginCode);
    if (!portal) throw new Error("Invalid or expired code. Request a new code.");
    const { data: user } = await supabaseAdmin.auth.admin.getUserById(portal.user_id);
    if (!user.user?.email) throw new Error("This portal is unavailable.");
    const { data: link, error: linkError } = await supabaseAdmin.auth.admin.generateLink({ type: "magiclink", email: user.user.email });
    if (linkError || !link.properties?.hashed_token || link.user?.id !== portal.user_id) throw new Error("We couldn't sign you in. Request a new code.");
    const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("Portal sign-in is unavailable.");
    const { createClient } = await import("@supabase/supabase-js");
    const verifier = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
    const { data: signed, error: signError } = await verifier.auth.verifyOtp({ token_hash: link.properties.hashed_token, type: "magiclink" });
    if (signError || signed.user?.id !== portal.user_id || !signed.session) throw new Error("We couldn't sign you in. Request a new code.");
    // This token came directly from Auth, not from user input.
    const payload = signed.session.access_token.split(".")[1];
    if (!payload) throw new Error("Unable to verify your sign-in.");
    const claims = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))) as Record<string, unknown>;
    const { grantApplicationAccess } = await import("./application-access.server");
    await grantApplicationAccess(supabaseAdmin, portal.user_id, claims["session_id"], "portal", expiresAt);
    return { accessToken: signed.session.access_token, refreshToken: signed.session.refresh_token, expiresAt };
  });

/** Owner-scoped logins: PIN required unless a live admin switch is verified server-side. */
export const readPortalCredentials = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ pin: z.string().regex(/^\d{6}$/, "Enter a 6-digit PIN.").optional(), newPin: z.string().regex(/^\d{6}$/, "Your new PIN must be 6 digits.").optional() }).strict().parse(input))
  .handler(async ({ data, context }) => {
    setResponseHeader("cache-control", "no-store");
    const { hasPortalAdminAccess } = await import("@/lib/portal-admin-access.server");
    const adminAccess = await hasPortalAdminAccess(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (!adminAccess && !data.pin) {
      const { data: user, error: userError } = await supabaseAdmin.auth.admin.getUserById(context.userId);
      const email = user.user?.email?.trim().toLowerCase();
      if (userError || !email) throw new Error("Unable to check your PIN setup. Please try again.");
      const { data: access, error: accessError } = await supabaseAdmin.from("manual_credential_access")
        .select("pin_hash").eq("email_key", await hash(email)).maybeSingle();
      if (accessError) throw new Error("Unable to check your PIN setup. Please try again.");
      return { pinRequired: true as const, needsPinSetup: portalPinNeedsSetup(access), mustChange: false as const, accounts: [], qdCodes: [], created: false, expiresAt: new Date().toISOString() };
    }
    let created = false;
    if (!adminAccess) {
    if (!data.pin) throw new Error("Enter your 6-digit PIN.");
    const { data: user } = await supabaseAdmin.auth.admin.getUserById(context.userId);
    const email = user.user?.email?.trim().toLowerCase();
    if (!email) throw new Error("Your account has no email saved.");
    const key = await hash(email);
    const { data: access } = await supabaseAdmin.from("manual_credential_access").select("pin_salt").eq("email_key", key).maybeSingle();
    const salt = access?.pin_salt || hex(crypto.getRandomValues(new Uint8Array(24)));
    const { data: result, error } = await supabaseAdmin.rpc("portal_verify_pin", { p_email_key: key, p_pin_hash: await hashPin(data.pin, salt), p_pin_salt: salt });
    if (error) throw new Error("Secure access is temporarily unavailable.");
    if (result === "locked") throw new Error("Too many wrong PINs. Access is locked for one hour.");
    if (result === "invalid") throw new Error("Wrong PIN. After five wrong tries, access is locked for one hour.");
    const { data: flag } = await supabaseAdmin.from("manual_credential_access").select("pin_must_change").eq("email_key", key).maybeSingle();
    if (flag?.pin_must_change) {
      // A PIN sent in a ticket is temporary: logins stay hidden until the customer picks their own.
      if (!data.newPin) return { pinRequired: false as const, mustChange: true as const, accounts: [], qdCodes: [], created: false, expiresAt: new Date().toISOString() };
      if (data.newPin === data.pin) throw new Error("Choose a new PIN that is different from the one we sent you.");
      const newSalt = hex(crypto.getRandomValues(new Uint8Array(24)));
      const { error: upErr } = await supabaseAdmin.from("manual_credential_access")
        .update({ pin_hash: await hashPin(data.newPin, newSalt), pin_salt: newSalt, pin_must_change: false, pin_attempts: 0, pin_locked_until: null })
        .eq("email_key", key);
      if (upErr) throw new Error("We couldn't save your new PIN. Please try again.");
    }
    created = result === "created";
    }
    const [{ data: profileId, error: profileError }, { data: saved, error: savedError }, { data: qd }] = await Promise.all([
      context.supabase.rpc("active_profile_credential"),
      context.supabase.rpc("player_owner_saved_logins"),
      supabaseAdmin.from("qd_dns_codes").select("id,label,code,notes").order("label"),
    ]);
    if (profileError || savedError) throw new Error("Unable to verify your selected account. Please reopen Service Credentials.");
    const accounts: ManualCredential[] = portalProfileCredentials(saved ?? [], profileId);
    // Connections come from the provider itself (DNS player_api user_info.max_connections).
    const { data: ps } = await supabaseAdmin.from("player_settings").select("dns").eq("id", 1).maybeSingle();
    const { normaliseDns } = await import("@/lib/player-link");
    const dns = normaliseDns(ps?.dns ?? "");
    if (dns) await Promise.all(accounts.map(async (a) => {
      if (!a.login || !a.password) return;
      try {
        const r = await fetch(`${dns}/player_api.php?username=${encodeURIComponent(a.login)}&password=${encodeURIComponent(a.password)}`, { signal: AbortSignal.timeout(8000) });
        if (!r.ok) return;
        const { realConnections } = await import("@/lib/player-connections");
        const n = realConnections((await r.json())?.user_info?.max_connections);
        if (n != null) a.connections = n;
      } catch { /* provider unreachable: card falls back to the package name */ }
    }));
    const qdCodes = (qd ?? []).map((q) => ({ id: String(q.id), label: String(q.label), code: String(q.code), notes: q.notes ? String(q.notes) : null }));
    return { pinRequired: false as const, mustChange: false as const, accounts, qdCodes, created, expiresAt: new Date(Date.now() + 10 * 60_000).toISOString() };
  });

/** Email ownership is proven only by entering the code emailed to the account address (portal unlock). */
async function assertPortalEmailProven(client: import("@supabase/supabase-js").SupabaseClient<import("@/integrations/supabase/types").Database>) {
  const { data: open, error } = await client.rpc("application_scope_open", { p_scope: "portal" });
  if (error || open !== true) throw new Error("Please open your customer portal with the emailed login code first.");
}

/** Signed-in customer: reset their own app-logins PIN and alert staff. The next PIN they enter becomes the new one. */
export const requestPortalPinReset = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("cache-control", "no-store");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: ok } = await supabaseAdmin.rpc("manual_credentials_throttle", { p_key: `portal-pin-reset:${context.userId}`, p_limit: 3 });
    if (!ok) throw new Error("Too many reset requests. Please try again in an hour.");
    const { data: user } = await supabaseAdmin.auth.admin.getUserById(context.userId);
    const email = user.user?.email?.trim().toLowerCase();
    if (!email) throw new Error("Your account has no email saved. Please contact support.");
    // The PIN row is matched by email, so only a proven (confirmed) address may reset it.
    if (!user.user?.email_confirmed_at) throw new Error("Please confirm your email address before resetting your PIN.");
    await assertPortalEmailProven(context.supabase);
    const key = await hash(email);
    const { data: cleared } = await supabaseAdmin
      .from("manual_credential_access")
      .update({ pin_hash: null, pin_salt: null, pin_attempts: 0, pin_locked_until: null })
      .eq("email_key", key)
      .not("pin_hash", "is", null)
      .select("email_key");
    if (!cleared?.length) throw new Error("You have not set a PIN yet — the first PIN you enter becomes your PIN.");
    const { data: me } = await supabaseAdmin.from("profiles").select("username").eq("id", context.userId).maybeSingle();
    const who = (me as { username?: string } | null)?.username || email;
    try {
      await supabaseAdmin.from("staff_notifications").insert({
        kind: "pin_reset",
        title: "Customer reset their app-logins PIN",
        body: `${who} asked to reset the PIN on their app logins. Their old PIN is cleared; the next PIN they enter becomes the new one.`,
        link_path: "/admin",
        entity_id: context.userId,
      } as never);
    } catch (e) {
      console.error("PIN reset staff alert failed:", e);
    }
    return { reset: true };
  });

/** Signed-in customer: email a fresh login code. */
export const requestMyPortalCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("cache-control", "no-store");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: ok } = await supabaseAdmin.rpc("manual_credentials_throttle", { p_key: `portal-self:${context.userId}`, p_limit: 5 });
    if (!ok) throw new Error("Too many requests. Please try again in an hour.");
    const { data: user } = await supabaseAdmin.auth.admin.getUserById(context.userId);
    const email = user.user?.email;
    if (!email) throw new Error("Your account has no email saved. Please contact support.");
    if (!user.user?.email_confirmed_at) throw new Error("Please verify your account email first.");
    const { issuePortalCode } = await import("@/lib/customer-portal-code.server");
    await issuePortalCode(supabaseAdmin, context.userId, email);
    return { sent: true };
  });

export const unlockMyPortalCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ loginCode: portalLoginCodeSchema }).strict().parse(input))
  .handler(async ({ data, context }) => {
    setResponseHeader("cache-control", "no-store");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { verifyPortalCode } = await import("@/lib/customer-portal-code.server");
    const expiresAt = await verifyPortalCode(supabaseAdmin, context.userId, data.loginCode);
    const { grantApplicationAccess } = await import("./application-access.server");
    await grantApplicationAccess(supabaseAdmin, context.userId, context.claims["session_id"], "portal", expiresAt);
    return { expiresAt };
  });

/** Forgot Account Login ticket owner: post a temporary 6-digit PIN into the ticket; it must be changed on first use. */
export const sendTicketTempPin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ ticketId: z.string().uuid() }).strict().parse(input))
  .handler(async ({ data, context }) => {
    setResponseHeader("cache-control", "no-store");
    const { data: t } = await context.supabase.from("tickets").select("id, user_id, status, ticket_categories(slug)").eq("id", data.ticketId).maybeSingle();
    const slug = (t as { ticket_categories?: { slug?: string } | null } | null)?.ticket_categories?.slug;
    if (!t || t.user_id !== context.userId || slug !== "account") throw new Error("Not allowed");
    if (t.status === "closed") throw new Error("This ticket is closed.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: ok } = await supabaseAdmin.rpc("manual_credentials_throttle", { p_key: `ticket-temp-pin:${context.userId}`, p_limit: 3 });
    if (!ok) throw new Error("Too many PIN requests. Please try again in an hour.");
    const { data: user } = await supabaseAdmin.auth.admin.getUserById(context.userId);
    const email = user.user?.email?.trim().toLowerCase();
    if (!email) throw new Error("Your account has no email saved. Please wait for our team.");
    await assertPortalEmailProven(context.supabase);
    const key = await hash(email);
    const pin = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
    const salt = hex(crypto.getRandomValues(new Uint8Array(24)));
    const { error } = await supabaseAdmin.from("manual_credential_access").upsert(
      { email_key: key, pin_hash: await hashPin(pin, salt), pin_salt: salt, pin_attempts: 0, pin_locked_until: null, pin_must_change: true },
      { onConflict: "email_key" },
    );
    if (error) throw new Error("We couldn't make a new PIN. Please try again.");
    const reply = `🔑 **Login helper**\n\nHere's your temporary PIN: **${pin}**\n\n1. Open **Service Credentials** and enter this PIN.\n2. You'll then be asked to choose your own new 6-digit PIN — this temporary one stops working once you do.\n\n🔗 [Open Service Credentials](/portal/logins)\n\nLet me know how you get on using the buttons below.`;
    await supabaseAdmin.from("ticket_messages").insert([
      { ticket_id: data.ticketId, sender_id: context.userId, content: "I've lost my PIN", is_internal: false },
      { ticket_id: data.ticketId, sender_id: context.userId, content: reply, is_internal: false },
    ]);
    return { sent: true };
  });
