import { useNewContentCounts } from "@/hooks/use-new-content-counts";
import { contentIsUnread } from "@/lib/new-content-read";
import { toast } from "sonner";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { isContentChannel, safePoster, unexpiredPost } from "@/lib/talk-new-content";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { getTalkContentDetails } from "@/lib/talk-content-details.functions";
import type { TalkContentDetails } from "@/lib/talk-content-details";

export type ContentPoster = {
  id: string;
  title: string;
  poster_url: string | null;
  label: string;
  details: string;
  category?: string;
  created_at: string;
  expires_at: string;
};
type DetailsLoader = (posterId: string) => Promise<TalkContentDetails>;
type PosterPage = { rows: ContentPoster[]; count: number };
type Watcher = {
  listeners: Set<(reconnected: boolean) => void>;
  channel: ReturnType<typeof supabase.channel>;
  timer?: ReturnType<typeof setTimeout>;
};

const PAGE_SIZE = 50;
// One private room, shared across remounts; never attach listeners to a subscribed room.
const watchers = new Map<string, Watcher>();
const closing = new Map<string, Promise<unknown>>();

export function watchTalkContent(topic: string, refresh: (reconnected: boolean) => void) {
  let stopped = false;
  let watcher: Watcher | undefined;
  const start = () => {
    if (stopped) return;
    watcher = watchers.get(topic);
    if (!watcher) {
      const listeners = new Set<(reconnected: boolean) => void>();
      let subscribed = false;
      const channel = supabase.channel(topic, { config: { private: true } }).on("broadcast", { event: "changed" }, () => listeners.forEach((fn) => fn(true))).subscribe((status) => {
        if (status === "SUBSCRIBED") {
          listeners.forEach((fn) => fn(subscribed));
          subscribed = true;
        }
      });
      watcher = { listeners, channel };
      watchers.set(topic, watcher);
    }
    clearTimeout(watcher.timer);
    watcher.listeners.add(refresh);
  };
  const pending = closing.get(topic);
  if (pending) void pending.then(start);
  else start();
  return () => {
    stopped = true;
    if (!watcher) return;
    watcher.listeners.delete(refresh);
    if (watcher.listeners.size) return;
    const last = watcher;
    last.timer = setTimeout(() => {
      watchers.delete(topic);
      const done = supabase.removeChannel(last.channel);
      closing.set(topic, done);
      void done.finally(() => closing.delete(topic));
    }, 0);
  };
}

export function ContentPosterDetails({ post, loadDetails, onClose }: { post: ContentPoster; loadDetails: DetailsLoader; onClose: () => void }) {
  const [details, setDetails] = useState<TalkContentDetails | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setDetails(null);
    setFailed(false);
    void loadDetails(post.id).then((value) => {
      if (active) setDetails(value);
    }, () => {
      if (active) setFailed(true);
    });
    return () => {
      active = false;
    };
  }, [post.id, loadDetails, attempt]);
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="break-words pr-6">{post.title}</DialogTitle>
          <DialogDescription>Synopsis and cast</DialogDescription>
        </DialogHeader>
        {failed ? (
          <div role="alert">
            <p>Details could not be loaded. Please try again.</p>
            <Button variant="outline" onClick={() => setAttempt((value) => value + 1)}>Try again</Button>
          </div>
        ) : !details ? (
          <p role="status">Loading details…</p>
        ) : (
          <div className="space-y-5 break-words">
            <section>
              <h4 className="mb-2 font-semibold">Synopsis</h4>
              <p className="whitespace-pre-line text-sm">{details.synopsis || "A synopsis has not been supplied for this title."}</p>
            </section>
            <section>
              <h4 className="mb-2 font-semibold">Starring</h4>
              <p className="whitespace-pre-line text-sm">{details.cast || "Cast information has not been supplied for this title."}</p>
            </section>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function ContentPosterList({ posts, now, loadDetails }: { posts: ContentPoster[]; now: number; loadDetails?: DetailsLoader }) {
  const [selected, setSelected] = useState<ContentPoster | null>(null);
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Automatic content posters">
        {posts.filter((post) => unexpiredPost(post.expires_at, now)).map((post, index) => {
          const poster = safePoster(post.poster_url);
          const category = post.category?.trim() ?? "";
          // Older title posts already embed the category after the year; show it only in its own bottom line.
          const details = post.label === "New episodes added" || !category
            ? post.details
            : post.details === category
              ? ""
              : post.details.endsWith(` · ${category}`)
                ? post.details.slice(0, -(category.length + 3))
                : post.details;
          return (
            <article key={post.id} className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface-2">
              {poster && (
                <img
                  src={poster}
                  alt={`${post.title} poster`}
                  width={300}
                  height={450}
                  loading={index === 0 ? "eager" : "lazy"}
                  fetchPriority={index === 0 ? "high" : "auto"}
                  className="aspect-[2/3] w-full object-contain bg-surface"
                  onError={(event) => { event.currentTarget.style.visibility = "hidden"; }}
                />
              )}
              <div className="space-y-2 p-4">
                <p className="text-xs font-semibold text-primary">{post.label} · Automatic</p>
                <h3 className="break-words text-base font-bold">{post.title}</h3>
                {details && <p className="whitespace-pre-line break-words text-sm text-muted-foreground">{details}</p>}
                <p className="text-xs text-muted-foreground">Added {new Date(post.created_at).toLocaleDateString("en-GB", { timeZone: "Europe/London" })} · Available here for 7 days</p>
                <p className="break-words text-sm text-muted-foreground">{post.label === "New film added" ? "Movies" : "Series"} → {category || "Section unavailable"}</p>
                {loadDetails && <Button variant="outline" onClick={() => setSelected(post)}>View details</Button>}
              </div>
            </article>
          );
        })}
      </div>
      {selected && loadDetails && unexpiredPost(selected.expires_at, now) && (
        <ContentPosterDetails key={selected.id} post={selected} loadDetails={loadDetails} onClose={() => setSelected(null)} />
      )}
    </>
  );
}

export function NewContentPosters({ slug, active = false, onCountChange }: { slug: string; active?: boolean; onCountChange?: (count: number) => void }) {
  const { user, hasAny } = useAuth();
  const queryClient = useQueryClient();
  const fetchDetails = useServerFn(getTalkContentDetails);
  const loadDetails = useCallback((posterId: string) => fetchDetails({ data: { posterId } }), [fetchDetails]);
  const allowed = !!user && isContentChannel(slug) && hasAny(["admin", "management", "staff", "moderator", "subscriber"]) && !hasAny(["pending", "banned"]);
  const readState = useNewContentCounts(allowed);
  const section = slug === "new-films" ? "movies" : "series";
  const channelQuery = useQuery({
    queryKey: ["new-content-channel", slug],
    enabled: allowed,
    queryFn: async () => {
      const { data, error } = await supabase.from("chat_channels").select("id").eq("slug", slug).maybeSingle();
      if (error) throw error;
      return data?.id ?? null;
    },
    staleTime: 60_000,
  });
  const channelId = channelQuery.data ?? null;
  const queryKey = useMemo(() => ["new-content-posters", user?.id ?? "", channelId] as const, [user?.id, channelId]);
  const [now, setNow] = useState(0);
  const query = useInfiniteQuery({
    queryKey,
    enabled: allowed && !!channelId,
    initialPageParam: null as { created_at: string; id: string } | null,
    queryFn: async ({ pageParam }) => {
      if (!channelId) throw new Error("Content channel unavailable");
      let request = supabase
        .from("talk_content_announcements")
        .select("id,title,poster_url,label,details,category,created_at,expires_at", { count: "exact" })
        .eq("channel_id", channelId)
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(PAGE_SIZE);
      if (pageParam) request = request.or(`created_at.lt.${pageParam.created_at},and(created_at.eq.${pageParam.created_at},id.lt.${pageParam.id})`);
      const { data, error, count } = await request;
      if (error) throw error;
      return { rows: (data ?? []) as ContentPoster[], count: count ?? 0 } satisfies PosterPage;
    },
    getNextPageParam: (lastPage) => {
      const last = lastPage.rows.at(-1);
      return lastPage.rows.length === PAGE_SIZE && last ? { created_at: last.created_at, id: last.id } : undefined;
    },
    staleTime: 10_000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });
  const posts = query.data?.pages.flatMap((page) => page.rows) ?? [];
  const count = query.data?.pages[0]?.count ?? 0;

  const newest = posts[0]?.created_at;
  useEffect(() => {
    if (!readState.isSuccess || !active || !allowed || !newest || !contentIsUnread(newest, readState.markers[section])) return;
    void readState.markSectionRead(section, newest).catch(() => toast.error("Could not save your read position. Please try again."));
  }, [active, allowed, newest, section, readState.isSuccess, readState.markers, readState.markSectionRead]);

  useEffect(() => {
    onCountChange?.(allowed ? count : 0);
  }, [allowed, count, onCountChange]);

  useEffect(() => {
    if (!allowed) return;
    if (!now) setNow(Date.now());
    const expiries = posts.map((post) => Date.parse(post.expires_at)).filter((at) => at > Date.now());
    const next = Math.min(...expiries);
    if (!Number.isFinite(next)) return;
    const timer = setTimeout(() => {
      setNow(Date.now());
      void queryClient.invalidateQueries({ queryKey });
    }, Math.min(2147483647, Math.max(1, next - Date.now())));
    return () => clearTimeout(timer);
  }, [allowed, query.data, now, queryClient, queryKey]);

  useEffect(() => {
    if (!allowed || !channelId) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = (force: boolean) => {
      const state = queryClient.getQueryState(queryKey);
      if (!force && (state?.fetchStatus === "fetching" || (state && Date.now() - state.dataUpdatedAt < 10_000))) return;
      clearTimeout(timer);
      timer = setTimeout(() => void queryClient.invalidateQueries({ queryKey }), 100);
    };
    const stop = watchTalkContent(`talk-content:${channelId}`, refresh);
    const onFocus = () => setNow(Date.now());
    window.addEventListener("focus", onFocus);
    return () => {
      clearTimeout(timer);
      stop();
      window.removeEventListener("focus", onFocus);
    };
  }, [allowed, channelId, queryClient, queryKey]);

  if (!allowed) return null;
  return (
    <section className="space-y-4" aria-label="New content announcements">
      <p className="text-sm text-muted-foreground">New additions are checked hourly. Episode checks rotate through the series catalogue. Automatic posters stay here for seven days.</p>
      {channelQuery.isPending ? (
        <p role="status">Loading new content…</p>
      ) : channelQuery.isError || !channelId ? (
        <p role="alert">New content could not be loaded. <Button variant="outline" onClick={() => void channelQuery.refetch()}>Try again</Button></p>
      ) : query.isPending ? (
        <p role="status">Loading new content…</p>
      ) : query.isError ? (
        <p role="alert">New content could not be loaded. <Button variant="outline" onClick={() => void query.refetch()}>Try again</Button></p>
      ) : (
        <>
          <ContentPosterList posts={posts} now={now} loadDetails={loadDetails} />
          {!posts.some((post) => unexpiredPost(post.expires_at, now)) && <p>No new additions to show yet.</p>}
          {query.hasNextPage && <Button variant="outline" disabled={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>More posters</Button>}
        </>
      )}
    </section>
  );
}
