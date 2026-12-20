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
    <div className="min-w-0 sm:col-span-2 2xl:col-span-3 rounded-xl border border-border bg-card p-2" data-testid="premier-league-fixture-picture">
      <div dangerouslySetInnerHTML={{ __html: view.dates }} />
      <img src={view.picture.url} alt={view.picture.title} width={1365} height={768}
        loading="lazy" className="m-0 aspect-video w-full rounded-lg object-contain"
        onError={() => setFailed(true)} />
    </div>
  );
}
