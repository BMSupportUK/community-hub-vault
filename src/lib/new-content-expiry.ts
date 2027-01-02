export const NEW_CONTENT_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
export function newContentCutoff(now = Date.now()): string {
  return new Date(now - NEW_CONTENT_LIFETIME_MS).toISOString();
}
export function currentNewContent<T extends { created_at: string }>(posts: T[], now = Date.now()): T[] {
  return posts.filter(post => Date.parse(post.created_at) > now - NEW_CONTENT_LIFETIME_MS);
}
