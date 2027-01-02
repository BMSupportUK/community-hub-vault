export const NEW_CONTENT_TABS = ["welcome", "movies", "series", "channel", "category"] as const;
export type NewContentTab = (typeof NEW_CONTENT_TABS)[number];
export type NewContentCounts = {
  channels: number;
  categories: number;
  movies: number;
  series: number;
};

export function resolveNewContentTab(requested: string | undefined, canViewPosters: boolean): NewContentTab {
  const tab = NEW_CONTENT_TABS.find((value) => value === requested) ?? "welcome";
  return !canViewPosters && (tab === "movies" || tab === "series") ? "welcome" : tab;
}

export function newContentTotal(counts: NewContentCounts, canViewPosters: boolean): number {
  return counts.channels + counts.categories + (canViewPosters ? counts.movies + counts.series : 0);
}

export function newContentTabForTalkSlug(slug: string): "movies" | "series" | null {
  if (slug === "new-films") return "movies";
  if (slug === "new-series") return "series";
  return null;
}
