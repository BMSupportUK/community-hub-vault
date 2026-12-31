import { SportsChannelLinking } from "@/components/app/SportsChannelLinking";
import { readChannelLinks } from "@/lib/sports-channel-links";
import type { Json } from "@/integrations/supabase/types";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { X, Upload, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { HtmlEditor } from "@/components/ui/html-editor";
import { toast } from "sonner";
import { pruneExpiredGuideEvents } from "@/lib/prune-expired-guide-events";
import { assertStableManualListing, assertStableSportsListing } from "@/lib/public-guide-safety";
import {
  dedupeSportsListingHtml,
  formatSportsListingBlock,
  formatSportsListingEvents,
  parseSportsListingBlock,
  clubChannelListingHtml,
  plainListingToHtml,
  refreshAutoGuideExcerpt,
  sortSportsListingEvents,
} from "@/lib/sports-listing-format";

type Category = { id: string; name: string; parent_id?: string | null };
type Subcategory = { id: string; category_id: string; name: string; sort_order: number; is_default: boolean };
type Blog = {
  id: string;
  category_id: string;
  title: string;
  excerpt: string | null;
  body: string | null;
  image_url: string | null;
  badge: string | null;
  refresh_notice: string | null;
  published: boolean;
  not_guaranteed: boolean;
  subcategory: string | null;
  channel_links?: unknown;
  updated_at?: string | null;
};

type EditDraft = {
  savedAt: string;
  baseUpdatedAt: string | null;
  value: Blog;
};

const DRAFT_KEY = "sports-guide-new-draft";
// Per-guide edit draft so unsaved changes to an existing guide survive a
// crash/reload instead of being wiped.
const editDraftKey = (id: string) => `sports-guide-edit-draft-${id}`;

// Must match SG_FOCUS_KEY in sports-guides.tsx — tells the list which card to
// return to after save/cancel.
const SG_FOCUS_KEY = "sports-guides-focus-id";
const focusGuideCard = (id: string | null | undefined) => {
  if (!id) return;
  try { sessionStorage.setItem(SG_FOCUS_KEY, id); } catch { /* ignore */ }
};

const londonDate = (value: string | Date) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));

const sameGuideVersion = (draft: EditDraft, row: Blog) =>
  draft.value.id === row.id &&
  draft.baseUpdatedAt === (row.updated_at ?? null) &&
  londonDate(draft.savedAt) === londonDate(new Date());

// Default body template for new guides. The reader splits one card per event
// using: date heading, then each event as time → event name → channels with a
// blank line between events. Keep this format so cards render correctly.
const DEFAULT_BODY_TEMPLATE =
  "<div>Saturday, 3rd October</div>" +
  "<div><br></div>" +
  "<div>19:45 BST</div>" +
  "<div>Home Team vs Away Team</div>" +
  "<div>Sky Sports Main Event | TNT Sports 1</div>" +
  "<div><br></div>" +
  "<div>20:00 BST</div>" +
  "<div>Home Team vs Away Team</div>" +
  "<div>Premier Sports 1</div>";

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Detect a leading time (optionally followed by zone). Captures: timeStr, rest.
// Accept both 10:30 GMT and common pasted listings like 10.30 GMT.
const LEADING_TIME_RE =
  /^\s*(\d{1,2}(?:[:.]\d{2})?\s*(?:am|pm|a\.m\.|p\.m\.)?\s*(?:GMT|UTC|UK|BST|CET|CEST|ET|EST|EDT|CT|CST|CDT|MT|MST|MDT|PT|PST|PDT|AEST|AEDT|JST|IST)?)\s*[-–—:|·•]?\s*(.*)$/i;

// Date heading. Tolerates a leading/trailing timezone abbreviation (e.g.
// "ET 25 May", "25 May ET") and a missing year ("25 May") so guides that
// only label US timings still split into proper date headings instead of
// leaking the zone label into the next event name.
const ZONE_ABBR_GROUP =
  "GMT|UTC|UK|BST|CET|CEST|ET|EST|EDT|CT|CST|CDT|MT|MST|MDT|PT|PST|PDT|AEST|AEDT|JST|IST";

// Rewrite lines that put the timezone BEFORE the time (e.g.
// "ET 7:00 PM Event - Channel" or "ET 19:45") into the canonical
// "<time> <zone> ..." shape so the rest of the normalizer treats them
// as proper event time rows.
// Require an actual time shape (HH:MM / HH.MM or am/pm suffix) so a
// date heading like "ET 25 May 2026" is NOT rewritten into a time line.
const LEADING_ZONE_TIME_LINE_RE = new RegExp(
  `^(\\s*)(${ZONE_ABBR_GROUP})\\s+(\\d{1,2}(?:[:.]\\d{2}\\s*(?:am|pm|a\\.m\\.|p\\.m\\.)?|\\s*(?:am|pm|a\\.m\\.|p\\.m\\.)))(\\b.*)$`,
  "i",
);
function moveLeadingZoneToTrailing(line: string): string {
  const m = line.match(LEADING_ZONE_TIME_LINE_RE);
  if (!m) return line;
  const [, pre, zone, time, rest] = m;
  return `${pre}${time} ${zone}${rest}`;
}
const DATE_RE = new RegExp(
  `^\\s*(?:(?:${ZONE_ABBR_GROUP})\\s+)?(?:(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\\b[\\s,]+)?(?:\\d{4}[-/.]\\d{1,2}[-/.]\\d{1,2}|\\d{1,2}[-/.]\\d{1,2}[-/.](?:\\d{2}|\\d{4})|\\d{1,2}(?:st|nd|rd|th)?\\s+[a-z]+(?:\\s+(?:\\d{2}|\\d{4}))?)(?:\\s+(?:${ZONE_ABBR_GROUP}))?\\s*$`,
  "i",
);

const isDateOnlyLine = (s: string) => DATE_RE.test(s.trim());

const isTimeOnlyLine = (s: string) =>
  /^\s*\d{1,2}(?:[:.]\d{2})?\s*(?:am|pm|a\.m\.|p\.m\.)?\s*(?:GMT|UTC|UK|BST|CET|CEST|ET|EST|EDT|CT|CST|CDT|MT|MST|MDT|PT|PST|PDT|AEST|AEDT|JST|IST)?\s*$/i.test(
    s,
  );

/**
 * Normalize pasted sports-guide text into the per-event block layout the
 * card renderer expects:
 *   <div>{date heading}</div>
 *   <div></div>
 *   <div>{time + zone}</div>
 *   <div>{event name}</div>
 *   <div>{channels}</div>
 *   <div></div>
 *   ...next event
 */
function normalizeSportsGuidePaste(text: string): string {
  const formattedListing = formatSportsListingBlock({ raw: text });
  if (formattedListing) return plainListingToHtml(formattedListing);

  const rawLines = text.replace(/\r\n?/g, "\n").split("\n");
  const lines = rawLines.map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  const out: string[] = [];
  const push = (s: string) =>
    out.push(s ? `<div>${escapeHtml(s)}</div>` : "<div><br></div>");

  let lastWasEventBlock = false;

  for (const rawLine of lines) {
    const line = moveLeadingZoneToTrailing(rawLine);
    if (isDateOnlyLine(line)) {
      if (lastWasEventBlock) push("");
      push(line);
      push("");
      lastWasEventBlock = false;
      continue;
    }

    // Already a clean time-only line → start of an event block as-is.
    if (isTimeOnlyLine(line)) {
      if (lastWasEventBlock) push("");
      push(line.replace(/^(\s*\d{1,2})\.(\d{2}\b)/, "$1:$2"));
      lastWasEventBlock = true;
      continue;
    }

    // Line starts with a time + extra content → split into time / rest.
    const m = line.match(LEADING_TIME_RE);
    if (m && m[1] && m[2]) {
      if (lastWasEventBlock) push("");
      push(m[1].trim().replace(/^(\d{1,2})\.(\d{2}\b)/, "$1:$2"));
      // Keep the complete text after the time as the event name. Punctuation
      // such as colons, dashes and pipes is valid inside titles; channels are
      // only recognised when they are supplied on their own following line.
      const rest = m[2].trim();
      push(rest);
      lastWasEventBlock = true;
      continue;
    }

    // Continuation line (event name or channels) — just append.
    push(line);
    lastWasEventBlock = true;
  }

  // Trailing blank line so the next paste/typed event starts cleanly.
  if (lastWasEventBlock) push("");
  return out.join("");
}

export function SportsGuideEditor({ blogId }: { blogId?: string }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [editing, setEditing] = useState<Blog | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const loadedGuideRef = useRef<Blog | null>(null);
  const [newSubName, setNewSubName] = useState("");
  const [addingSub, setAddingSub] = useState(false);

  const addSubcategory = async () => {
    if (!editing) return;
    const name = newSubName.trim();
    if (!name) return;
    if (!editing.category_id) {
      toast.error("Pick a category first");
      return;
    }
    const dupe = subcategories.some(
      (s) =>
        s.category_id === editing.category_id &&
        s.name.toLowerCase() === name.toLowerCase(),
    );
    if (dupe) {
      toast.error("That sub-category already exists");
      return;
    }
    setAddingSub(true);
    const existingForCat = subcategories.filter(
      (s) => s.category_id === editing.category_id,
    );
    const nextOrder =
      (existingForCat.reduce((m, s) => Math.max(m, s.sort_order ?? 0), 0) || 0) + 10;
    const { data, error } = await supabase
      .from("sports_subcategories")
      .insert({
        category_id: editing.category_id,
        name,
        sort_order: nextOrder,
        is_default: false,
      })
      .select("id, category_id, name, sort_order, is_default")
      .single();
    setAddingSub(false);
    if (error || !data) {
      toast.error(error?.message ?? "Failed to add sub-category");
      return;
    }
    setSubcategories((prev) => [...prev, data as Subcategory]);
    setEditing((e) => (e ? { ...e, subcategory: (data as Subcategory).name } : e));
    setNewSubName("");
    toast.success("Sub-category added");
  };

  const uploadCover = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be under 5MB");
      return;
    }
    setUploading(true);
    const ext = file.name.split(".").pop()?.toLowerCase() || "png";
    const path = `${user?.id ?? "anon"}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage
      .from("sports-guide-covers")
      .upload(path, file, { cacheControl: "3600", upsert: false, contentType: file.type });
    if (error) {
      setUploading(false);
      return toast.error(error.message);
    }
    const { data } = supabase.storage.from("sports-guide-covers").getPublicUrl(path);
    setEditing((e) => (e ? { ...e, image_url: data.publicUrl } : e));
    setUploading(false);
    toast.success("Cover uploaded");
  };

  useEffect(() => {
    (async () => {
      const [{ data: cats }, { data: subs }] = await Promise.all([
        supabase.from("sports_categories").select("id, name, parent_id").order("sort_order"),
        supabase
          .from("sports_subcategories")
          .select("id, category_id, name, sort_order, is_default")
          .order("sort_order"),
      ]);
      setCategories((cats ?? []) as Category[]);
      setSubcategories((subs ?? []) as Subcategory[]);
      if (blogId) {
        const { data, error } = await supabase
          .from("sports_blogs")
          .select("*")
          .eq("id", blogId)
          .maybeSingle();
        if (error || !data) {
          toast.error(error?.message ?? "Blog not found");
          navigate({ to: "/sports-guides" });
          return;
        }
        // Listings are auto-cleared a few hours after the last event so the
        // public page never shows stale times. Keep a copy around so opening
        // the editor still shows the previous listing to edit/reuse.
        const row = data as Blog & {
          archived_body?: string | null;
          archived_excerpt?: string | null;
        };
        const rawBody = row.body ?? row.archived_body ?? null;
        // Only keep events that haven't happened yet — expired listings are
        // dropped so editing starts from the still-relevant fixtures.
        let restoredBody = rawBody;
        let prunedExpired = false;
        // Imported listings intentionally open unpublished so staff can add
        // the date. Never prune an unpublished draft before that edit.
        if (rawBody && row.published) {
          try {
            const pruned = pruneExpiredGuideEvents(rawBody);
            if (pruned !== rawBody) {
              restoredBody = pruned;
              prunedExpired = true;
            }
          } catch (e) {
            console.error("[SportsGuideEditor] pruneExpiredGuideEvents failed", e);
          }
        }
        const restoredExcerpt = row.excerpt ?? row.archived_excerpt ?? null;
        // If there's a locally saved edit draft for this guide, restore it
        // over the stored version so a crash/reload never wipes in-progress
        // edits for the current date.
        let editDraft: EditDraft | null = null;
        try {
          const rawDraft = localStorage.getItem(editDraftKey(blogId));
          if (rawDraft) {
            const parsed = JSON.parse(rawDraft) as Partial<EditDraft>;
            if (parsed.savedAt && parsed.value && "baseUpdatedAt" in parsed) {
              editDraft = parsed as EditDraft;
            } else {
              localStorage.removeItem(editDraftKey(blogId));
            }
          }
        } catch {
          editDraft = null;
          localStorage.removeItem(editDraftKey(blogId));
        }
        const loadedGuide = { ...(row as Blog), body: restoredBody, excerpt: restoredExcerpt };
        loadedGuideRef.current = loadedGuide;
        if (editDraft && sameGuideVersion(editDraft, loadedGuide)) {
          setEditing(editDraft.value);
          toast.message("Unsaved changes restored from before the reload.");
        } else {
          if (editDraft) localStorage.removeItem(editDraftKey(blogId));
          setEditing(loadedGuide);
          if (!row.body && row.archived_body) {
            toast.message("Previous listing restored — it had expired and was cleared from the public page.");
          }
          if (prunedExpired) {
            toast.message("Expired events removed — only upcoming events are shown.");
          }
        }
      } else {
        // Restore previously saved draft if present so users don't lose work
        // when navigating away and coming back.
        let draft: Blog | null = null;
        try {
          const raw = localStorage.getItem(DRAFT_KEY);
          if (raw) draft = JSON.parse(raw) as Blog;
        } catch {
          draft = null;
        }
        const initialCatId = draft?.category_id || cats?.[0]?.id || "";
        const defaultSubForCat =
          (subs ?? []).find(
            (s) => s.category_id === initialCatId && s.is_default,
          )?.name ?? null;
        setEditing({
          id: "",
          category_id: initialCatId,
          title: draft?.title ?? "",
          excerpt: draft?.excerpt ?? "",
          body: draft?.body ?? DEFAULT_BODY_TEMPLATE,
          image_url: draft?.image_url ?? "",
          badge: draft?.badge ?? "",
          refresh_notice: draft?.refresh_notice ?? "",
          published: draft?.published ?? true,
          not_guaranteed: draft?.not_guaranteed ?? false,
          subcategory: draft?.subcategory ?? defaultSubForCat,
        });
        if (draft && (draft.title || draft.body || draft.excerpt || draft.image_url)) {
          toast.message("Draft restored");
        }
      }
      setLoading(false);
    })();
  }, [blogId, navigate]);

  // Persist draft to localStorage on every change so it survives
  // navigation/refresh/crashes until the blog is saved or cancelled.
  // New guides use one shared key; edits use a per-guide key so the stored
  // version is never the only copy of in-progress work.
  useEffect(() => {
    if (!editing) return;
    try {
      const key = blogId ? editDraftKey(blogId) : DRAFT_KEY;
      if (blogId) {
        const loadedGuide = loadedGuideRef.current;
        if (!loadedGuide || JSON.stringify(editing) === JSON.stringify(loadedGuide)) {
          localStorage.removeItem(key);
          return;
        }
        const draft: EditDraft = {
          savedAt: new Date().toISOString(),
          baseUpdatedAt: loadedGuide.updated_at ?? null,
          value: editing,
        };
        localStorage.setItem(key, JSON.stringify(draft));
      } else {
        localStorage.setItem(key, JSON.stringify(editing));
      }
    } catch {
      /* ignore quota errors */
    }
  }, [editing, blogId]);

  const close = () => {
    try {
      localStorage.removeItem(blogId ? editDraftKey(blogId) : DRAFT_KEY);
    } catch { /* ignore */ }
    // Cancelling an edit returns to that guide's card, same as saving does.
    focusGuideCard(editing?.id || blogId);
    navigate({
      to: "/sports-guides",
      // Keep the list's scroll position; the focus-key effect scrolls the
      // card into view and a router scroll-to-top would wipe it out.
      resetScroll: false,
      search: {
        cat: editing?.category_id || undefined,
        // Always send the guide's own sub-section (blank string when it has
        // none) so the list shows this guide's card instead of the default.
        sub: editing?.subcategory ?? "",
      },
    });
  };

  const save = async () => {
    if (!editing) return;
    if (!editing.title.trim() || !editing.category_id) {
      toast.error("Title and category are required");
      return;
    }
    setSaving(true);
    try {
    const subsForCat = subcategories.filter((s) => s.category_id === editing.category_id);
    const defaultSubName =
      subsForCat.find((s) => s.is_default)?.name ?? null;
    const payload: {
      category_id: string;
      title: string;
      excerpt: string | null;
      body: string | null;
      image_url: string | null;
      badge: string | null;
      refresh_notice: string | null;
      published: boolean;
      not_guaranteed: boolean;
      subcategory: string | null;
      channel_links: NonNullable<Json>;
      sort_order?: number;
    } = {
      category_id: editing.category_id,
      title: editing.title.trim(),
      excerpt: editing.excerpt?.trim() || null,
      body: editing.body?.trim() || null,
      image_url: editing.image_url?.trim() || null,
      badge: editing.badge?.trim() || null,
      refresh_notice: editing.refresh_notice?.trim() || null,
      published: editing.published,
      not_guaranteed: editing.not_guaranteed,
      channel_links: readChannelLinks(editing.channel_links) as NonNullable<Json>,
      subcategory:
        subsForCat.length > 0 && editing.subcategory
          ? editing.subcategory
          : defaultSubName,
    };
    // Manual guides must use the same canonical per-event layout as every
    // imported guide, even when staff typed or edited the body rather than
    // pasting it. Rich media is left untouched.
    if (payload.body) {
      const containsRichContent = /data-link-preview|<img|<iframe|<video|<table/i.test(payload.body);
      if (!containsRichContent) {
        const events = parseSportsListingBlock(payload.body);
        if (events.length > 0) {
          const formatted = plainListingToHtml(
            formatSportsListingEvents(sortSportsListingEvents(events), { channels: [] }),
          );
          assertStableManualListing(sortSportsListingEvents(events), formatted);
          payload.body = formatted;
        }
      }
      // Every save (draft or published) also clears repeat entries with the
      // same date, time, event and channel.
      const deduped = dedupeSportsListingHtml(payload.body, editing.title);
      if (deduped !== null) {
        payload.body = deduped;
        toast.info("Guide formatted and duplicate listings removed before saving");
      }
      const clubs = clubChannelListingHtml(payload.body, payload.title);
      if (clubs !== null) payload.body = clubs;
      if (!containsRichContent) assertStableSportsListing(parseSportsListingBlock(payload.body), payload.body);
      // Auto-generated card summaries ("Wednesday, 23rd September · 09:00
      // BST") go stale when the body is edited by hand. Refresh them from the
      // first listing so the card never shows an old date; staff-typed custom
      // summaries are left alone.
      if (!containsRichContent) {
        payload.excerpt = refreshAutoGuideExcerpt(payload.excerpt, payload.body);
      }
    }
    if (!editing.id) {
      // Append to the end of the chosen category so the admin-defined order is preserved.
      const { data: maxRow } = await supabase
        .from("sports_blogs")
        .select("sort_order")
        .eq("category_id", editing.category_id)
        .order("sort_order", { ascending: false })
        .limit(1)
        .maybeSingle();
      payload.sort_order = ((maxRow?.sort_order ?? 0) as number) + 10;
    }
    let savedId = editing.id;
    if (editing.id) {
      const { error } = await supabase.from("sports_blogs").update(payload).eq("id", editing.id);
      if (error) {
        console.error("[SportsGuideEditor] save error", error);
        toast.error(error.message || "Failed to save blog");
        return;
      }
    } else {
      const { data: inserted, error } = await supabase
        .from("sports_blogs")
        .insert({ ...payload, created_by: user?.id ?? null })
        .select("id")
        .single();
      if (error) {
        console.error("[SportsGuideEditor] save error", error);
        toast.error(error.message || "Failed to save blog");
        return;
      }
      savedId = inserted?.id ?? "";
    }
    try {
      localStorage.removeItem(editing.id ? editDraftKey(editing.id) : DRAFT_KEY);
    } catch { /* ignore */ }
    // The guide list can remain mounted in React Query while this editor is
    // open. Remove every user's cached copy so returning to the cards reads
    // the saved `published` value instead of rendering the old draft state.
    void queryClient.invalidateQueries({ queryKey: ["sports-guides-data"] });
    toast.success(
      payload.published
        ? "Published — now visible on the public Sports Guide"
        : "Saved as draft — not visible on the public Sports Guide",
    );
    // Return to the saved guide's card (works for brand-new guides too).
    focusGuideCard(savedId);
    navigate({
      to: "/sports-guides",
      resetScroll: false,
      search: {
        cat: editing.category_id || undefined,
        sub: payload.subcategory ?? "",
      },
    });
    } catch (e: any) {
      console.error("[SportsGuideEditor] unexpected save error", e);
      toast.error(e?.message || "Unexpected error while saving");
    } finally {
      setSaving(false);
    }
  };

  const subsForEditing = editing
    ? subcategories.filter((s) => s.category_id === editing.category_id)
    : [];

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-gradient-to-br from-[#1a0b2e] via-[#2d1b4e] to-[#1a0b2e]">
      <header className="flex items-center justify-between gap-4 px-8 py-5 border-b border-purple-500/30 bg-purple-950/60 backdrop-blur shrink-0">
        <h1 className="font-display text-2xl font-bold bg-gradient-to-r from-violet-400 via-fuchsia-400 to-blue-400 bg-clip-text text-transparent">
          {blogId ? "Edit blog" : "Add blog"}
        </h1>
        <div className="flex items-center gap-2">
          <Button variant="ghost" className="text-purple-200 hover:text-white hover:bg-purple-800/60" onClick={close}>
            <X className="size-4 mr-1" /> Cancel
          </Button>
          <Button onClick={save} disabled={saving || loading} className="bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white border-0">
            {saving ? "Saving…" : editing?.published ? "Publish guide" : "Save draft"}
          </Button>
        </div>
      </header>
      <div className="flex-1 overflow-y-auto">
        {loading || !editing ? (
          <div className="px-6 py-12 text-center text-purple-200/70">Loading…</div>
        ) : (
          <div className="max-w-3xl mx-auto px-6 py-8 space-y-4">
            <div>
              <Label className="text-purple-100">Category</Label>
              <select
                className="mt-1 w-full bg-purple-950/50 border border-purple-500/30 text-purple-50 rounded-md px-3 py-2 text-sm"
                value={editing.category_id}
                onChange={(e) => {
                  const newCatId = e.target.value;
                  const def =
                    subcategories.find((s) => s.category_id === newCatId && s.is_default)
                      ?.name ?? null;
                  setEditing({ ...editing, category_id: newCatId, subcategory: def });
                }}
              >
                {categories
                  // Main headings only group other categories — guides live on the ones below them.
                  .filter((c) => !categories.some((k) => k.parent_id === c.id))
                  .map((c) => {
                    const parent = c.parent_id ? categories.find((p) => p.id === c.parent_id)?.name : null;
                    return (
                      <option key={c.id} value={c.id}>{parent ? `${parent} / ${c.name}` : c.name}</option>
                    );
                  })}
              </select>
            </div>
            {subsForEditing.length > 0 && (
              <div>
                <Label className="text-purple-100">Sub-category</Label>
                <select
                  className="mt-1 w-full bg-purple-950/50 border border-purple-500/30 text-purple-50 rounded-md px-3 py-2 text-sm"
                  value={editing.subcategory ?? ""}
                  onChange={(e) => setEditing({ ...editing, subcategory: e.target.value || null })}
                >
                  <option value="">— None —</option>
                  {subsForEditing.map((sub) => (
                    <option key={sub.id} value={sub.name}>
                      {sub.name}{sub.is_default ? " (default)" : ""}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-purple-300/70 mt-1">Used to filter this guide under the category pills. Manage sub-categories in the Categories tab.</p>
              </div>
            )}
            {editing.category_id && (
              <div>
                <Label className="text-purple-100">Add new sub-category</Label>
                <div className="mt-1 flex gap-2">
                  <Input
                    value={newSubName}
                    onChange={(e) => setNewSubName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addSubcategory();
                      }
                    }}
                    placeholder="e.g. Premier League"
                    className="bg-purple-950/50 border-purple-500/30 text-purple-50"
                  />
                  <Button
                    type="button"
                    onClick={addSubcategory}
                    disabled={addingSub || !newSubName.trim()}
                    className="bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white border-0 shrink-0"
                  >
                    {addingSub ? "Adding…" : "Add"}
                  </Button>
                </div>
                <p className="text-[11px] text-purple-300/70 mt-1">Creates a new sub-category under the selected category and selects it for this guide.</p>
              </div>
            )}
            <div>
              <Label className="text-purple-100">Title</Label>
              <Input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="bg-purple-950/50 border-purple-500/30 text-purple-50" />
            </div>
            <div>
              <Label className="text-purple-100">Cover image</Label>
              <div className="mt-1 flex flex-col sm:flex-row gap-3">
                <div className="w-full sm:w-48 aspect-[16/10] rounded-md border border-purple-500/30 bg-purple-950/50 overflow-hidden grid place-items-center text-purple-300/60 shrink-0">
                  {editing.image_url ? (
                    <img src={editing.image_url} alt="Cover preview" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xs">No cover</span>
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadCover(f);
                      e.target.value = "";
                    }}
                  />
                  <Button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                    className="bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white border-0"
                  >
                    {uploading ? <Loader2 className="size-4 mr-1 animate-spin" /> : <Upload className="size-4 mr-1" />}
                    {uploading ? "Uploading…" : "Upload image"}
                  </Button>
                  <Input
                    value={editing.image_url ?? ""}
                    onChange={(e) => setEditing({ ...editing, image_url: e.target.value })}
                    placeholder="…or paste an image URL"
                    className="bg-purple-950/50 border-purple-500/30 text-purple-50 placeholder:text-purple-300/50"
                  />
                </div>
              </div>
            </div>
            <div>
              <Label className="text-purple-100">Badge (optional)</Label>
              <Input value={editing.badge ?? ""} onChange={(e) => setEditing({ ...editing, badge: e.target.value })} placeholder="e.g. Updated with New Listings" className="bg-purple-950/50 border-purple-500/30 text-purple-50 placeholder:text-purple-300/50" />
            </div>
            <div>
              <Label className="text-purple-100">Refresh notice (optional)</Label>
              <Input
                value={editing.refresh_notice ?? ""}
                onChange={(e) => setEditing({ ...editing, refresh_notice: e.target.value })}
                placeholder="e.g. Refresh your player to load tonight's matches"
                className="bg-purple-950/50 border-purple-500/30 text-purple-50 placeholder:text-purple-300/50"
              />
              <p className="text-[11px] text-purple-300/70 mt-1">Shown as a highlighted notice under the guide title.</p>
            </div>
            <div>
              <Label className="text-purple-100">Excerpt</Label>
              <Textarea rows={3} value={editing.excerpt ?? ""} onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })} className="bg-purple-950/50 border-purple-500/30 text-purple-50" />
            </div>
            <div>
              <Label className="text-purple-100">Body</Label>
              <p className="text-[11px] text-purple-300/70 mb-1">
                Format per event: <strong>date heading</strong> at the top, then for each event a
                line with the <strong>time + zone</strong> (e.g. <code>19:45 GMT</code>), a line with the
                <strong> event name</strong>, a line with the <strong>channel(s)</strong>, then a blank line
                before the next event. Each event becomes its own card.
              </p>
              <HtmlEditor
                value={editing.body ?? ""}
                onChange={(html) => setEditing({ ...editing, body: html })}
                placeholder="Saturday, 3rd October\n\n19:45 BST\nHome vs Away\nSky Sports Main Event"
                pasteTransform={normalizeSportsGuidePaste}
              />
            </div>
            <SportsChannelLinking value={editing.channel_links} body={editing.body} onChange={(v) => setEditing({ ...editing, channel_links: v })} />
            <label className="flex items-center gap-2 text-sm text-purple-100">
              <input
                type="checkbox"
                checked={editing.published}
                onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
              />
              <span>
                Published
                <span className="ml-2 text-xs text-purple-300/70">
                  {editing.published ? "Public visitors can see this guide" : "Only staff can see this draft"}
                </span>
              </span>
            </label>
            <label className="flex items-center gap-2 text-sm text-purple-100">
              <input
                type="checkbox"
                checked={editing.not_guaranteed}
                onChange={(e) => setEditing({ ...editing, not_guaranteed: e.target.checked })}
              />
              Not Guaranteed
            </label>
          </div>
        )}
      </div>
    </div>
  );
}