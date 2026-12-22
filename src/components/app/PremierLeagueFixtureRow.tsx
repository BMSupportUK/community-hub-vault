import { useMemo, useState } from "react";
import { matchingFixturePicture, type FixturePicture } from "@/lib/premier-league-fixture-cards";

/** Existing annotated rows keep their dates, local-day notices and text fallback. */
export function PremierLeagueFixtureRow({ html, pictures }: { html: string; pictures: FixturePicture[] }) {
  const [failed, setFailed] = useState(false);
  const view = useMemo(() => {
    if (typeof document === "undefined") return null;
    const holder = document.createElement("div");
    holder.innerHTML = html;
    const row = holder.querySelector<HTMLElement>("[data-tz-row][data-tz-utc]");
    const title = row?.querySelector("[data-tz-name]")?.textContent;
    const utc = row?.getAttribute("data-tz-utc");
    if (!title || !utc || row?.classList.contains("hidden")) return null;
    const picture = matchingFixturePicture(title, Number(utc), pictures);
    return picture ? { picture, dates: row?.firstElementChild?.outerHTML ?? "" } : null;
  }, [html, pictures]);
  if (!view || failed) return <div dangerouslySetInnerHTML={{ __html: html }} />;
  return (
    <div className="flex h-full min-w-0 flex-col rounded-xl border border-border bg-card p-2" data-testid="premier-league-fixture-picture">
      <div className="h-16 shrink-0 overflow-y-auto" dangerouslySetInnerHTML={{ __html: view.dates }} />
      <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-lg" data-testid="fixture-picture-frame">
        <img src={view.picture.url} alt={view.picture.title} width={1365} height={768}
          loading="lazy" className="absolute inset-0 m-0 h-full w-full object-contain"
          style={view.picture.crop && (view.picture.crop.width < 1 || view.picture.crop.height < 1) ? { maxWidth: "none", objectFit: "fill", width: `${100 / view.picture.crop.width}%`, height: `${100 / view.picture.crop.height}%`, left: `${-100 * view.picture.crop.x / view.picture.crop.width}%`, top: `${-100 * view.picture.crop.y / view.picture.crop.height}%` } : undefined}
          onError={() => setFailed(true)} />
      </div>
    </div>
  );
}
