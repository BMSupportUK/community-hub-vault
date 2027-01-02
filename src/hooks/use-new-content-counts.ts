import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { newContentCutoff } from "@/lib/new-content-expiry";
import type { NewContentCounts, NewContentTab } from "@/lib/new-content-tabs";

export const EMPTY_CONTENT_COUNTS: NewContentCounts = { channels: 0, categories: 0, movies: 0, series: 0 };
const EMPTY_MARKERS: Record<string, string> = {};
export function useNewContentCounts(canViewPosters: boolean) {
  const { user } = useAuth();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["new-content-navigation-counts", user?.id, canViewPosters],
    enabled: !!user,
    queryFn: async () => {
      if (!user) throw new Error("Sign in required");
      const [{ data: positions, error }, { data: reads, error: readError }] = await Promise.all([
        supabase.from("new_content_section_reads").select("section,read_at").eq("user_id", user.id),
        supabase.from("new_content_reads").select("post_id,read_at").eq("user_id", user.id).gt("read_at", newContentCutoff()),
      ]);
      if (error || readError) throw error ?? readError;
      const markers: Record<string, string> = {};
      for (const position of positions ?? []) markers[position.section] = position.read_at;
      const tvCount = async (kind: "channel" | "category") => {
        let request = supabase.from("new_content_posts").select("id", { count: "exact", head: true }).eq("kind", kind).gt("created_at", newContentCutoff());
        if (markers[kind]) request = request.gt("created_at", markers[kind]!);
        const ids = (reads ?? []).map((read) => read.post_id);
        if (ids.length) request = request.not("id", "in", `(${ids.join(",")})`);
        const result = await request;
        if (result.error) throw result.error;
        return result.count ?? 0;
      };
      const posterCount = async (slug: string, section: string) => {
        if (!canViewPosters) return 0;
        const channel = await supabase.from("chat_channels").select("id").eq("slug", slug).maybeSingle();
        if (channel.error) throw channel.error;
        if (!channel.data) return 0;
        let request = supabase.from("talk_content_announcements").select("id", { count: "exact", head: true }).eq("channel_id", channel.data.id).gt("expires_at", new Date().toISOString());
        if (markers[section]) request = request.gt("created_at", markers[section]!);
        const result = await request;
        if (result.error) throw result.error;
        return result.count ?? 0;
      };
      const [channels, categories, movies, series] = await Promise.all([tvCount("channel"), tvCount("category"), posterCount("new-films", "movies"), posterCount("new-series", "series")]);
      return { counts: { channels, categories, movies, series }, markers };
    },
    staleTime: 10_000,
    refetchInterval: 30_000,
  });
  const markSectionRead = useCallback(async (section: Exclude<NewContentTab, "welcome">, through: string) => {
    if (!user) return;
    const { error } = await supabase.rpc("mark_new_content_section_read", { _section: section, _through: through });
    if (error) throw error;
    await client.invalidateQueries({ queryKey: ["new-content-navigation-counts", user.id] });
  }, [user?.id, client]);
  return { ...query, counts: user ? query.data?.counts ?? EMPTY_CONTENT_COUNTS : EMPTY_CONTENT_COUNTS, markers: query.data?.markers ?? EMPTY_MARKERS, markSectionRead };
}
