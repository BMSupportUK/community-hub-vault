// Poll only while the guide is visible; Query pauses this in background tabs.
export const sportsGuideLiveOptions = {
  staleTime: 0,
  refetchInterval: 15_000,
  refetchOnWindowFocus: true,
  refetchOnReconnect: true,
} as const;

// Pictures can change without the listing text changing. Include their saved
// references, not just updated_at, to avoid retaining a previous signed image.
export function guidePictureRevision(guide: { updated_at?: string | null; fixture_cards?: unknown } | null | undefined) {
  return JSON.stringify([guide?.updated_at ?? null, guide?.fixture_cards ?? null]);
}
