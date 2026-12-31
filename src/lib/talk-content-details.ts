export type TalkContentDetails = { synopsis: string; cast: string };
const record = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
function text(value: unknown, limit: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<[^>]*>/g, ' ')
    .replace(/https?:\/\/[^\s<>]+/gi, '').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim().slice(0, limit);
}
export function contentDetails(raw: unknown): TalkContentDetails {
  const root=record(raw), info=record(root['info']), movie=record(root['movie_data']);
  const synopsis=[info['plot'],info['description'],movie['plot'],movie['description']].map(value=>text(value,12000)).find(Boolean) ?? '';
  const cast=[info['cast'],info['actors'],movie['cast'],movie['actors']].map(value=>text(value,4000)).find(Boolean) ?? '';
  return {synopsis,cast};
}