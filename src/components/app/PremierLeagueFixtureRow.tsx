import { useMemo, useState } from "react";
import { matchingFixturePicture, type FixturePicture } from "@/lib/premier-league-fixture-cards";

/** The picture a listing row shows, with its date line; null when the row stays as text. */
export function fixtureRowPicture(html: string, pictures: FixturePicture[]): { picture: FixturePicture; dates: string } | null {
    if (typeof document === "undefined") return null;
    const holder = document.createElement("div");
    holder.innerHTML = html;
    const row = holder.querySelector<HTMLElement>("[data-tz-row][data-tz-utc]");
    const title = row?.querySelector("[data-tz-name]")?.textContent;
    const utc = row?.getAttribute("data-tz-utc");
    if (!title || !utc || row?.classList.contains("hidden")) return null;
    const picture = matchingFixturePicture(title, Number(utc), pictures);
    return picture ? { picture, dates: row?.firstElementChild?.outerHTML ?? "" } : null;
}
/** Fixture cards run earliest start first; equal starts retain their saved channel order. */
export function sortFixtureRowsByStart(items: string[]): string[] {
  return items
    .map((html, index) => {
      if (typeof document === "undefined") return { html, index, start: null as number | null };
      const holder = document.createElement("div");
      holder.innerHTML = html;
      const value = holder.querySelector<HTMLElement>("[data-tz-row][data-tz-utc]")?.getAttribute("data-tz-utc");
      const parsed = value == null ? NaN : Number(value);
      return { html, index, start: Number.isFinite(parsed) ? parsed : null };
    })
    .sort((a, b) => {
      if (a.start === null || b.start === null) {
        if (a.start !== b.start) return a.start === null ? 1 : -1;
        return a.index - b.index;
      }
      return a.start - b.start || a.index - b.index;
    })
    .map(({ html }) => html);
}

/**
 * In a whole-picture guide every posted picture is one card: the first listed match of a
 * picture shows it complete, and the other matches on that same picture are not repeated.
 */
export function repeatedPictureRows(items: string[], pictures: FixturePicture[]): Set<number> {
  const seen = new Set<string>();
  const repeated = new Set<number>();
  items.forEach((html, index) => {
    const path = fixtureRowPicture(html, pictures)?.picture.path;
    if (!path) return;
    if (seen.has(path)) repeated.add(index); else seen.add(path);
  });
  return repeated;
}
/** Resolve a search hit to its visible card, including a shared whole-picture card. */
export function searchedFixtureRow(items: string[], query: string, pictures: FixturePicture[], whole: boolean): number {
  if (typeof document === "undefined") return -1;
  const terms = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!terms.length) return -1;
  const index = items.findIndex((html) => {
    const holder = document.createElement("div");
    holder.innerHTML = html;
    if (holder.querySelector(".hidden,[hidden]")) return false;
    const text = (holder.textContent ?? "").toLocaleLowerCase().replace(/\u00a0/g, " ").replace(/[–—]/g, "-");
    return terms.every((term) => text.includes(term));
  });
  if (index < 0 || !whole) return index;
  const path = fixtureRowPicture(items[index]!, pictures)?.picture.path;
  return path ? items.findIndex((html) => fixtureRowPicture(html, pictures)?.picture.path === path) : index;
}
/** Existing annotated rows keep their dates, local-day notices and text fallback. */
type FixtureRowProps = {
  html: string;
  pictures: FixturePicture[];
  whole?: boolean;
  hideUnpictured?: boolean;
  postponed?: boolean;
  onFailed?: (path: string) => void;
  onPostpone?: (picture: FixturePicture) => void;
  picture?: FixturePicture;
};

export function PremierLeagueFixtureRow({ html, pictures, whole = false, hideUnpictured = false, postponed: marked = false, picture, onFailed, onPostpone }: FixtureRowProps) {
  const [failed, setFailed] = useState(false);
  const view = useMemo(() => picture ? { picture, dates: "" } : fixtureRowPicture(html, pictures), [html, pictures, picture]);
  const postponed = marked || Boolean(view?.picture.postponed);
  if (!view || failed) return hideUnpictured ? null : <div dangerouslySetInnerHTML={{ __html: html }} />;
  const card = (
    <div className={`flex h-full min-w-0 flex-col rounded-xl border border-border bg-card p-2 ${postponed ? "opacity-50 saturate-50" : ""}`}>
      {picture ? <div className="h-16 shrink-0 overflow-y-auto">{picture.date} · Postponed</div> : <div className="h-16 shrink-0 overflow-y-auto" dangerouslySetInnerHTML={{ __html: view.dates }} />}
      <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-lg" data-testid="fixture-picture-frame">
        <img src={view.picture.url} alt={view.picture.title} width={1365} height={768}
          loading="lazy" className="absolute inset-0 m-0 h-full w-full object-contain"
          style={!whole && view.picture.crop && (view.picture.crop.width < 1 || view.picture.crop.height < 1) ? { maxWidth: "none", objectFit: "fill", width: `${100 / view.picture.crop.width}%`, height: `${100 / view.picture.crop.height}%`, left: `${-100 * view.picture.crop.x / view.picture.crop.width}%`, top: `${-100 * view.picture.crop.y / view.picture.crop.height}%` } : undefined}
          onError={() => { setFailed(true); onFailed?.(view.picture.path); }} />
      </div>
    </div>
  );
  const banner = postponed ? (
    <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden rounded-xl" data-testid="fixture-postponed-banner">
      <div className="w-[125%] -rotate-6 border-y-4 border-red-200 bg-red-700/95 py-2 text-center text-xl font-black uppercase tracking-[0.16em] text-white shadow-xl sm:text-2xl">
        Postponed
      </div>
    </div>
  ) : null;
  if (onPostpone && !postponed) {
    return (
      <button
        type="button"
        data-testid="premier-league-fixture-picture"
        aria-label={`Postpone ${view.picture.title}`}
        className="relative block h-full w-full min-w-0 cursor-pointer rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => onPostpone(view.picture)}
      >
        {card}
      </button>
    );
  }
  return <div className="relative h-full min-w-0" data-testid="premier-league-fixture-picture">{card}{banner}</div>;
}
