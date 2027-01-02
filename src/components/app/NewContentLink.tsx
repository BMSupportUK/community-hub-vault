import { Link } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { newContentCutoff } from "@/lib/new-content-expiry";
import { newContentTotal, type NewContentCounts } from "@/lib/new-content-tabs";
import { watchTalkContent } from "@/components/app/NewContentPosters";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const EMPTY: NewContentCounts = { channels: 0, categories: 0, movies: 0, series: 0 };

export function NewContentLink({ children, className }: { children: ReactNode; className: string }) {
  const { user, hasAny } = useAuth();
  const canViewPosters = hasAny(["admin", "management", "staff", "moderator", "subscriber"]) && !hasAny(["pending", "banned"]);
  const client = useQueryClient();
  const key = ["new-content-navigation-counts", user?.id, canViewPosters] as const;
  const query = useQuery({
    queryKey: key,
    enabled: !!user,
    queryFn: async () => {
      const tvCount = async (kind: "channel" | "category") => {
        const { count, error } = await supabase.from("new_content_posts").select("id", { count: "exact", head: true }).eq("kind", kind).gt("created_at", newContentCutoff());
        if (error) throw error;
        return count ?? 0;
      };
      const posterCount = async (slug: string) => {
        if (!canViewPosters) return 0;
        const { data: channel, error: channelError } = await supabase.from("chat_channels").select("id").eq("slug", slug).maybeSingle();
        if (channelError) throw channelError;
        if (!channel) return 0;
        const { count, error } = await supabase.from("talk_content_announcements").select("id", { count: "exact", head: true }).eq("channel_id", channel.id).gt("expires_at", new Date().toISOString());
        if (error) throw error;
        return count ?? 0;
      };
      const [channels, categories, movies, series] = await Promise.all([tvCount("channel"), tvCount("category"), posterCount("new-films"), posterCount("new-series")]);
      return { channels, categories, movies, series };
    },
    staleTime: 10_000,
    refetchInterval: 30_000,
  });

  useEffect(() => {
    if (!user) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void client.invalidateQueries({ queryKey: ["new-content-navigation-counts", user.id] }), 100);
    };
    const tv = supabase.channel(`new-content-nav-${crypto.randomUUID()}`).on("postgres_changes", { event: "*", schema: "public", table: "new_content_posts" }, refresh).subscribe();
    const stops: (() => void)[] = [];
    if (canViewPosters) {
      void supabase.from("chat_channels").select("id").in("slug", ["new-films", "new-series"]).then(({ data }) => {
        if (stopped) return;
        for (const channel of data ?? []) stops.push(watchTalkContent(`talk-content:${channel.id}`, (force) => { if (force) refresh(); }));
      });
    }
    return () => {
      stopped = true;
      clearTimeout(timer);
      stops.forEach((stop) => stop());
      void supabase.removeChannel(tv);
    };
  }, [user?.id, canViewPosters, client]);

  const counts = user ? query.data ?? EMPTY : EMPTY;
  const total = newContentTotal(counts, canViewPosters);
  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Link to="/new-content" aria-label={`New Content (${total})`} className={`relative ${className}`}>
            {children}
            <span data-testid="new-content-navigation-count" className={`absolute -top-1 -right-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-destructive px-1.5 text-xs font-bold tabular-nums text-destructive-foreground shadow-lg ring-2 ring-background ${total > 0 ? "motion-safe:animate-pulse" : ""}`}>{total}</span>
          </Link>
        </TooltipTrigger>
        <TooltipContent className="z-[1000] min-w-44" side="top">
          <p className="mb-1 font-bold">New Content — {total} total</p>
          {query.isError ? <p>Counts could not refresh. Try opening New Content.</p> : <>
            <p>New Channels: {counts.channels}</p>
            <p>New Categories: {counts.categories}</p>
            {canViewPosters && <><p>Movies: {counts.movies}</p><p>Series: {counts.series}</p></>}
            <p className="mt-1 text-[10px]">Additions from the last seven days</p>
          </>}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}