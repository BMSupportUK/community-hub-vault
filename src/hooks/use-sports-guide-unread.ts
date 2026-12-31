import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const SPORTS_GUIDE_READ_CHANGED = "sports-guide-read-changed";
export const sportsGuideUnreadKey = (userId: string) => ["sports-guide-unread", userId] as const;

// The desktop rail and phone drawer coexist. Share the private topics rather
// than attaching a second listener to an already-subscribed channel.
type Watcher = {
  listeners: Set<(force: boolean) => void>;
  channels: ReturnType<typeof supabase.channel>[];
  closeTimer?: ReturnType<typeof setTimeout>;
};
const watchers = new Map<string, Watcher>();
const closing = new Map<string, Promise<unknown>>();

function watch(topic: string, refresh: (force: boolean) => void) {
  let stopped = false;
  let watcher: Watcher | undefined;
  const start = () => {
    if (stopped) return;
    watcher = watchers.get(topic);
    if (!watcher) {
      const next: Watcher = { listeners: new Set(), channels: [] };
      watchers.set(topic, next);
      watcher = next;
      let subscribed = false;
      const channel = supabase.channel(topic, { config: { private: true } })
        .on("broadcast", { event: "changed" }, () => next.listeners.forEach((fn) => fn(true)))
        .subscribe((status) => {
          if (status !== "SUBSCRIBED") return;
          // Catch missed broadcasts on reconnect. Query's freshness check
          // skips a redundant read after the initial subscription.
          next.listeners.forEach((fn) => fn(subscribed));
          subscribed = true;
        });
      next.channels.push(channel);
    }
    clearTimeout(watcher.closeTimer);
    watcher.listeners.add(refresh);
  };
  const previousClose = closing.get(topic);
  if (previousClose) void previousClose.then(start);
  else start();
  return () => {
    stopped = true;
    if (!watcher) return;
    watcher.listeners.delete(refresh);
    if (watcher.listeners.size) return;
    const last = watcher;
    last.closeTimer = setTimeout(() => {
      watchers.delete(topic);
      const done = Promise.all(last.channels.map((channel) => supabase.removeChannel(channel)));
      closing.set(topic, done);
      void done.finally(() => closing.delete(topic));
    }, 0);
  };
}

export function useSportsGuideUnread(userId: string | null) {
  const queryClient = useQueryClient();
  const key = sportsGuideUnreadKey(userId ?? "signed-out");
  const query = useQuery({
    queryKey: key,
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("sports_guide_unread_count");
      if (error) throw error;
      return Number(data ?? 0);
    },
    staleTime: 10_000,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });
  useEffect(() => {
    if (!userId) return;
    const queryKey = sportsGuideUnreadKey(userId);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = (force = true) => {
      if (!force) {
        const state = queryClient.getQueryState(queryKey);
        if (state?.fetchStatus === "fetching" || (state && Date.now() - state.dataUpdatedAt < 10_000)) return;
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        void queryClient.invalidateQueries({ queryKey });
      }, 100);
    };
    const stopGuides = watch("sports-guide-badge", refresh);
    const stopReads = watch(`sports-guide-reads:${userId}`, refresh);
    const onRead = () => refresh();
    window.addEventListener(SPORTS_GUIDE_READ_CHANGED, onRead);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(SPORTS_GUIDE_READ_CHANGED, onRead);
      stopGuides();
      stopReads();
    };
  }, [userId, queryClient]);
  return userId ? query.data ?? 0 : 0;
}