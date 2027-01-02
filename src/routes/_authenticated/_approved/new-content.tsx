import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Sparkles,
  Plus,
  Loader2,
  Paperclip,
  X,
  FileText,
  Pencil,
  Trash2,
  Hash,
  FolderPlus,
  Check,
  Circle,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import defaultCover from "@/assets/new-content-cover.jpg";
import newContentBg from "@/assets/new-content-bg.jpg";
import { currentNewContent, newContentCutoff } from "@/lib/new-content-expiry";
import { NewContentPosters } from "@/components/app/NewContentPosters";
import { newContentTotal, resolveNewContentTab, type NewContentTab } from "@/lib/new-content-tabs";

export const Route = createFileRoute("/_authenticated/_approved/new-content")({
  validateSearch: (search: Record<string, unknown>): { tab?: string } => {
    const tab = search["tab"];
    return typeof tab === "string" ? { tab } : {};
  },
  component: NewContentPage,
  head: () => ({
    meta: [
      { title: "New Content | BM Support" },
      { name: "description", content: "See newly added BM Support channels, categories, films and series, including the latest episode additions." },
      { property: "og:title", content: "New Content | BM Support" },
      { property: "og:description", content: "See newly added BM Support channels, categories, films and series, including the latest episode additions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

type Kind = "channel" | "category";

interface Attachment {
  name: string;
  url: string;
  size: number;
  type: string;
}

interface Post {
  id: string;
  kind: Kind;
  title: string;
  description: string | null;
  attachments: Attachment[];
  created_at: string;
  updated_at: string;
  created_by: string | null;
}

async function uploadFiles(files: File[]): Promise<Attachment[]> {
  const out: Attachment[] = [];
  for (const f of files) {
    if (f.size > 25 * 1024 * 1024) {
      toast.error(`${f.name} is over 25MB`);
      continue;
    }
    const safe = f.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safe}`;
    const { error } = await supabase.storage
      .from("new-content-attachments")
      .upload(path, f, { cacheControl: "3600", upsert: false, contentType: f.type || undefined });
    if (error) {
      toast.error(`Upload failed: ${error.message}`);
      continue;
    }
    const { data } = supabase.storage.from("new-content-attachments").getPublicUrl(path);
    out.push({ name: f.name, url: data.publicUrl, size: f.size, type: f.type });
  }
  return out;
}

function AttachmentList({ items }: { items: Attachment[] }) {
  if (!items?.length) return null;
  return (
    <div className="flex flex-wrap gap-2 mt-3">
      {items.map((a, i) => {
        const isImg = a.type?.startsWith("image/");
        return isImg ? (
          <a key={i} href={a.url} target="_blank" rel="noreferrer">
            <img src={a.url} alt={a.name} className="size-24 rounded-lg object-cover border border-border hover:opacity-80" />
          </a>
        ) : (
          <a
            key={i}
            href={a.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-border bg-surface/70 text-xs hover:border-primary text-foreground"
          >
            <FileText className="size-3.5" />
            <span className="max-w-[180px] truncate">{a.name}</span>
          </a>
        );
      })}
    </div>
  );
}

function NewContentPage() {
  const { user, hasAny } = useAuth();
  const canManage = hasAny(["admin", "management", "staff"]);
  const canViewPosters = hasAny(["admin", "management", "staff", "moderator", "subscriber"]) && !hasAny(["pending", "banned"]);
  const navigate = useNavigate();
  const requestedTab = Route.useSearch().tab;
  const tab = resolveNewContentTab(requestedTab, canViewPosters);
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [reads, setReads] = useState<Record<string, string>>({});
  const [baselineAt, setBaselineAt] = useState<string | null>(null);
  const [editor, setEditor] = useState<{ open: boolean; kind: Kind; post?: Post } | null>(null);
  const [viewing, setViewing] = useState<Post | null>(null);
  const [posterCounts, setPosterCounts] = useState({ movies: 0, series: 0 });

  const setTab = useCallback((value: NewContentTab) => {
    void navigate({ to: "/new-content", search: value === "welcome" ? {} : { tab: value }, replace: true });
  }, [navigate]);
  const onMoviesCount = useCallback((count: number) => {
    setPosterCounts((previous) => previous.movies === count ? previous : { ...previous, movies: count });
  }, []);
  const onSeriesCount = useCallback((count: number) => {
    setPosterCounts((previous) => previous.series === count ? previous : { ...previous, series: count });
  }, []);

  const load = async () => {
    const { data } = await supabase
      .from("new_content_posts")
      .select("id, kind, title, description, attachments, created_at, updated_at, created_by")
      .gt("created_at", newContentCutoff())
      .order("created_at", { ascending: false });
    setPosts(currentNewContent((data as Post[] | null) ?? []));
  };

  useEffect(() => {
    load();
    const expiryRefresh = window.setInterval(() => load(), 30_000);
    const ch = supabase
      .channel(`new-content-posts-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "new_content_posts" }, () => load())
      .subscribe();
    return () => { window.clearInterval(expiryRefresh); supabase.removeChannel(ch); };
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    (async () => {
      const [{ data: rs }, { data: prof }] = await Promise.all([
        supabase.from("new_content_reads").select("post_id, read_at").eq("user_id", user.id),
        supabase.from("profiles").select("new_content_baseline_at").eq("id", user.id).maybeSingle(),
      ]);
      const map: Record<string, string> = {};
      for (const r of (rs ?? []) as { post_id: string; read_at: string }[]) map[r.post_id] = r.read_at;
      setReads(map);
      let baseline = (prof as { new_content_baseline_at: string | null } | null)?.new_content_baseline_at ?? null;
      if (!baseline) {
        baseline = new Date().toISOString();
        await supabase.from("profiles").update({ new_content_baseline_at: baseline }).eq("id", user.id);
      }
      setBaselineAt(baseline);
    })();
  }, [user?.id]);

  const isUnread = (p: Post) => {
    const upd = new Date(p.updated_at ?? p.created_at).getTime();
    if (baselineAt && upd <= new Date(baselineAt).getTime()) return false;
    const r = reads[p.id];
    if (!r) return true;
    return new Date(r).getTime() < upd;
  };

  const markRead = async (p: Post) => {
    if (!user?.id) return;
    const now = new Date().toISOString();
    setReads((prev) => ({ ...prev, [p.id]: now }));
    const { error } = await supabase
      .from("new_content_reads")
      .upsert({ user_id: user.id, post_id: p.id, read_at: now }, { onConflict: "user_id,post_id" });
    if (error) toast.error(error.message);
  };

  const markUnread = async (p: Post) => {
    if (!user?.id) return;
    setReads((prev) => { const n = { ...prev }; delete n[p.id]; return n; });
    const { error } = await supabase
      .from("new_content_reads")
      .delete()
      .eq("user_id", user.id)
      .eq("post_id", p.id);
    if (error) toast.error(error.message);
  };

  const channels = useMemo(() => (posts ?? []).filter((p) => p.kind === "channel"), [posts]);
  const categories = useMemo(() => (posts ?? []).filter((p) => p.kind === "category"), [posts]);
  const totalCount = newContentTotal({
    channels: channels.length,
    categories: categories.length,
    movies: posterCounts.movies,
    series: posterCounts.series,
  }, canViewPosters);

  const remove = async (id: string) => {
    if (!confirm("Delete this post?")) return;
    const { error } = await supabase.from("new_content_posts").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Deleted");
  };

  const renderList = (items: Post[], kind: Kind) => (
    <div className="space-y-5">
      {canManage && (
        <Button
          onClick={() => setEditor({ open: true, kind })}
          className="w-full sm:w-auto bg-gradient-primary text-primary-foreground border-0 shadow-glow hover:opacity-90"
        >
          <Plus className="size-4 mr-1" /> Add {kind === "channel" ? "Channel" : "Category"} Post
        </Button>
      )}
      {posts === null ? (
        <div className="grid place-items-center py-16 text-muted-foreground"><Loader2 className="size-5 animate-spin" /></div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center text-muted-foreground bg-surface/50">
          No {kind === "channel" ? "new channel" : "new category"} posts yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {items.map((p) => {
            // Always use the default header image so every channel/category
            // post shows the same cover as the New Content section itself.
            const coverUrl = defaultCover;
            const unread = isUnread(p);
            return (
              <article
                key={p.id}
                className={`rounded-2xl bg-surface/70 overflow-hidden flex flex-col group transition-all border ${unread ? "border-primary/70 shadow-glow" : "border-border hover:border-primary/60 hover:shadow-glow"}`}
              >
                <div className="aspect-[16/10] bg-surface-2/70 relative overflow-hidden">
                  <img
                    src={coverUrl}
                    alt={p.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-background/10 to-transparent pointer-events-none" />
                  {unread && (
                    <div className="absolute top-2 right-2 px-2 py-1 rounded-md bg-primary text-primary-foreground text-[10px] font-bold uppercase tracking-wide shadow-lg">
                      New
                    </div>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col gap-2">
                  <div className="flex flex-wrap gap-2">
                    <span className="text-xs px-2 py-1 rounded-md bg-primary/15 text-primary-glow font-medium border border-primary/30 inline-flex items-center gap-1">
                      {kind === "channel" ? <Hash className="size-3" /> : <FolderPlus className="size-3" />}
                      {kind === "channel" ? "New Channel" : "New Category"}
                    </span>
                    {unread && (
                      <span className="size-2 rounded-full bg-primary-glow shadow-glow self-center" title="Unread" />
                    )}
                  </div>
                  <h3 className="font-display font-semibold text-lg leading-snug text-foreground">{p.title}</h3>
                  {p.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2 whitespace-pre-wrap">{p.description}</p>
                  )}
                  <div className="text-[11px] text-muted-foreground mt-1">
                    Posted {new Date(p.created_at).toLocaleDateString("en-GB")}
                  </div>
                  <div className="mt-auto pt-3 flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      className="min-w-[140px] flex-1 bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white border-0"
                      onClick={() => { setViewing(p); if (unread) markRead(p); }}
                    >
                      Click to Read
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="text-muted-foreground hover:text-foreground hover:bg-surface-2"
                      title={unread ? "Mark as read" : "Mark as unread"}
                      onClick={() => (unread ? markRead(p) : markUnread(p))}
                    >
                      {unread ? <Check className="size-4" /> : <Circle className="size-4" />}
                    </Button>
                    {canManage && (
                      <>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="text-muted-foreground hover:text-foreground hover:bg-surface-2"
                          onClick={() => setEditor({ open: true, kind, post: p })}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="text-muted-foreground hover:text-foreground hover:bg-surface-2"
                          onClick={() => remove(p.id)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div
      className="flex-1 overflow-y-auto bg-background bg-cover bg-center bg-no-repeat bg-fixed relative"
      style={{ backgroundImage: `url(${newContentBg})` }}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: "rgba(5, 10, 20, 0.55)" }}
        aria-hidden
      />
      <div className="relative z-10">
      <header className="px-4 md:px-8 pt-6 md:pt-8 pb-4 md:pb-6 border-b border-border bg-surface/70 backdrop-blur flex items-center gap-3">
        <div className="size-10 md:size-12 rounded-2xl bg-gradient-primary grid place-items-center shadow-glow shrink-0">
          <Sparkles className="size-5 md:size-6 text-white" />
        </div>
        <div className="min-w-0">
          <h1 className="font-display text-xl md:text-3xl font-bold text-gradient-primary bg-clip-text text-transparent">New Content</h1>
          <p className="text-muted-foreground mt-1 text-xs md:text-sm">New channels, categories, films and series</p>
        </div>
      </header>

      <div className="px-4 md:px-8 py-4 md:py-6">
        <Tabs value={tab} onValueChange={(v) => setTab(v as NewContentTab)} className="w-full min-w-0">
          <TabsList className={`grid grid-cols-1 min-[380px]:grid-cols-2 md:grid-cols-3 ${canViewPosters ? "xl:grid-cols-5" : "xl:grid-cols-3"} w-full max-w-5xl h-auto gap-1 bg-surface/70 border border-border overflow-hidden`}>
            <TabsTrigger value="welcome" className="min-w-0 w-full text-xs sm:text-sm px-2 sm:px-3 py-2 whitespace-normal text-center leading-tight break-words data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Welcome ({totalCount})</TabsTrigger>
            <TabsTrigger value="channel" className="min-w-0 w-full text-xs sm:text-sm px-2 sm:px-3 py-2 whitespace-normal text-center leading-tight break-words data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              New Channels ({channels.length})
            </TabsTrigger>
            <TabsTrigger value="category" className="min-w-0 w-full text-xs sm:text-sm px-2 sm:px-3 py-2 whitespace-normal text-center leading-tight break-words data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              New Categories ({categories.length})
            </TabsTrigger>
            {canViewPosters && (
              <>
                <TabsTrigger value="movies" className="min-w-0 w-full text-xs sm:text-sm px-2 sm:px-3 py-2 whitespace-normal text-center leading-tight break-words data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Movies ({posterCounts.movies})</TabsTrigger>
                <TabsTrigger value="series" className="min-w-0 w-full text-xs sm:text-sm px-2 sm:px-3 py-2 whitespace-normal text-center leading-tight break-words data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Series ({posterCounts.series})</TabsTrigger>
              </>
            )}
          </TabsList>

          <TabsContent value="welcome" className="mt-6">
            <div className="rounded-2xl bg-surface/70 border border-border p-5 sm:p-10 shadow-glow overflow-hidden">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-gradient-primary bg-clip-text text-transparent leading-tight">
                Welcome to New Content
              </h2>
              <p className="mt-3 text-base sm:text-lg text-foreground/90 max-w-2xl">
                Stay up to date with every new channel, category, film and series added to the platform.
              </p>
              <p className="mt-4 text-muted-foreground max-w-2xl">
                Browse the <span className="font-semibold text-foreground">New Channels</span> and <span className="font-semibold text-foreground">New Categories</span> tabs for TV additions{canViewPosters ? ", or Movies and Series for the latest titles and episode updates" : ""}. All new-content entries stay here for seven days after posting.
              </p>
              <div className="mt-6 grid gap-2 sm:flex sm:flex-wrap">
                <Button onClick={() => setTab("channel")} className="w-full sm:w-auto min-w-0 bg-gradient-primary text-primary-foreground border-0 shadow-glow hover:opacity-90">
                  <Hash className="size-4 mr-1" /> View new channels
                </Button>
                <Button onClick={() => setTab("category")} variant="outline" className="w-full sm:w-auto min-w-0 border-border bg-surface/60 text-foreground hover:bg-surface-2">
                  <FolderPlus className="size-4 mr-1" /> View new categories
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="channel" className="mt-6">{renderList(channels, "channel")}</TabsContent>
          <TabsContent value="category" className="mt-6">{renderList(categories, "category")}</TabsContent>
          {canViewPosters && (
            <>
              <TabsContent value="movies" forceMount hidden={tab !== "movies"} className="mt-6"><NewContentPosters slug="new-films" onCountChange={onMoviesCount} /></TabsContent>
              <TabsContent value="series" forceMount hidden={tab !== "series"} className="mt-6"><NewContentPosters slug="new-series" onCountChange={onSeriesCount} /></TabsContent>
            </>
          )}
        </Tabs>
      </div>

      {editor?.open && user && (
        <PostEditor
          kind={editor.kind}
          post={editor.post}
          userId={user.id}
          onClose={() => setEditor(null)}
          onSaved={() => { setEditor(null); load(); }}
        />
      )}
      {viewing && (
        <PostViewer post={viewing} onClose={() => setViewing(null)} />
      )}
      </div>
    </div>
  );
}

function PostViewer({ post, onClose }: { post: Post; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm grid place-items-center p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-popover shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border sticky top-0 bg-popover/95 backdrop-blur z-10">
          <h2 className="font-display text-xl font-bold text-popover-foreground pr-4">
            <span className="text-xs uppercase tracking-wider text-primary-glow block mb-1">
              {post.kind === "channel" ? "New Channel" : "New Category"}
            </span>
            {post.title}
          </h2>
          <button onClick={onClose} className="size-8 rounded-lg hover:bg-surface-2 text-muted-foreground grid place-items-center shrink-0">
            <X className="size-4" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div className="text-xs text-muted-foreground">Posted {new Date(post.created_at).toLocaleString("en-GB")}</div>
          {post.description && (
            <p className="text-sm text-foreground/90 whitespace-pre-wrap">{post.description}</p>
          )}
          <AttachmentList items={post.attachments ?? []} />
        </div>
      </div>
    </div>
  );
}

function PostEditor({
  kind,
  post,
  userId,
  onClose,
  onSaved,
}: {
  kind: Kind;
  post?: Post;
  userId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(post?.title ?? "");
  const [description, setDescription] = useState(post?.description ?? "");
  const [files, setFiles] = useState<File[]>([]);
  const [existing, setExisting] = useState<Attachment[]>(post?.attachments ?? []);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!title.trim()) { toast.error("Title required"); return; }
    setSaving(true);
    try {
      const uploaded = files.length ? await uploadFiles(files) : [];
      const attachments = [...existing, ...uploaded];
      if (post) {
        const { error } = await supabase
          .from("new_content_posts")
          .update({ title: title.trim(), description: description.trim() || null, attachments: attachments as unknown as never })
          .eq("id", post.id);
        if (error) throw error;
        toast.success("Updated");
      } else {
        const { error } = await supabase.from("new_content_posts").insert({
          kind,
          title: title.trim(),
          description: description.trim() || null,
          attachments: attachments as unknown as never,
          created_by: userId,
        });
        if (error) throw error;
        toast.success("Posted");
      }
      onSaved();
    } catch (e: any) {
      toast.error(e.message ?? "Failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-background/75 backdrop-blur-sm grid place-items-center p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-xl rounded-2xl border border-border bg-popover p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-bold text-popover-foreground">
            {post ? "Edit" : "New"} {kind === "channel" ? "Channel" : "Category"} Post
          </h2>
          <button onClick={onClose} className="size-8 rounded-lg hover:bg-surface-2 text-muted-foreground grid place-items-center">
            <X className="size-4" />
          </button>
        </div>
        <div className="space-y-3">
          <div>
            <label className="text-xs uppercase tracking-wider text-muted-foreground">Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={kind === "channel" ? "New channel name" : "New category name"}
              className="mt-1 w-full rounded-lg bg-surface/70 border border-border px-3 py-2 text-sm text-white outline-none focus:border-fuchsia-400"
            />
          </div>
          <div>
            <label className="text-xs uppercase tracking-wider text-muted-foreground">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
              placeholder="What's been added? Include details, info, and any setup notes."
              className="mt-1 w-full rounded-lg bg-surface/70 border border-border px-3 py-2 text-sm text-white outline-none focus:border-fuchsia-400 resize-none"
            />
          </div>
          <div>
            <label className="text-xs uppercase tracking-wider text-muted-foreground">Attachments</label>
            <div className="mt-1 space-y-2">
              <label className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-border bg-surface/70 text-xs text-foreground cursor-pointer hover:border-primary">
                <Paperclip className="size-3.5" /> Attach files
                <input
                  type="file"
                  multiple
                  className="hidden"
                  disabled={saving}
                  onChange={(e) => {
                    const list = Array.from(e.target.files ?? []);
                    setFiles((f) => [...f, ...list]);
                    e.target.value = "";
                  }}
                />
              </label>
              {existing.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {existing.map((a, i) => (
                    <span key={i} className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-border bg-surface/70 text-[11px] text-foreground">
                      <span className="max-w-[160px] truncate">{a.name}</span>
                      <button type="button" onClick={() => setExisting((arr) => arr.filter((_, j) => j !== i))} className="text-muted-foreground hover:text-destructive">
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              {files.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {files.map((f, i) => (
                    <span key={i} className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-border bg-surface/70 text-[11px] text-foreground">
                      <span className="max-w-[160px] truncate">{f.name}</span>
                      <button type="button" onClick={() => setFiles((arr) => arr.filter((_, j) => j !== i))} className="text-muted-foreground hover:text-destructive">
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose} disabled={saving} className="border-border bg-surface/60 text-foreground hover:bg-surface-2">
              Cancel
            </Button>
            <Button onClick={save} disabled={saving} className="bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white border-0">
              {saving ? <Loader2 className="size-4 animate-spin" /> : post ? "Save" : "Post"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}