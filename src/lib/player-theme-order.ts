/** All players preserve this feed order for categories and the themes inside them. */
export function orderPlayerThemes<T extends { id: string; name: string; grp: string }>(items: readonly T[]): T[] {
  const compare = (a: string, b: string) => a.trim().localeCompare(b.trim(), "en-GB", { sensitivity: "base" });
  return [...items].sort((a, b) =>
    compare(a.grp || "Other", b.grp || "Other") || compare(a.name, b.name) || compare(a.id, b.id));
}