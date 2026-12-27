import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import paddy from "@/assets/paddy-the-baddy-soft-v2.webp.asset.json";
import lando from "@/assets/lando-and-lewis-soft-v2.webp.asset.json";
import moses from "@/assets/moses-itauma-soft-v1.webp.asset.json";
import juninho from "@/assets/juninho-paulista-soft-v1.webp.asset.json";
import speedway from "@/assets/speedway-grand-prix-soft-v1.webp.asset.json";
import cosmicWave from "@/assets/cosmic-wave-soft-v1.webp.asset.json";
import redWaves from "@/assets/red-waves-soft-v1.webp.asset.json";
import pinkSparkleWave from "@/assets/pink-sparkle-wave-soft-v2.webp.asset.json";
import blushPinkWaves from "@/assets/blush-pink-waves-soft-v2.webp.asset.json";
import oceanBlueWaves from "@/assets/ocean-blue-waves-soft-v1.webp.asset.json";
import goldBronzeWaves from "@/assets/gold-bronze-waves-soft-v1.webp.asset.json";
import redCreamWaves from "@/assets/red-cream-waves-soft-v1.webp.asset.json";
import santaClaus from "@/assets/santa-claus-soft-v1.webp.asset.json";
import mobland from "@/assets/mobland-soft-v1.webp.asset.json";
import bluey from "@/assets/bluey-soft-v1.webp.asset.json";
import italianJob from "@/assets/the-italian-job-soft-v2.webp.asset.json";
import stAndrews from "@/assets/st-andrews-day-full-v2.webp.asset.json";
import stPatricks from "@/assets/st-patricks-day-full-v2.webp.asset.json";
import stDavids from "@/assets/st-davids-day-full-v2.webp.asset.json";
import stGeorges from "@/assets/st-georges-day-full-v2.webp.asset.json";
import middlesbrough from "@/assets/middlesbrough-anniversary-v7.webp.asset.json";
import middlesbroughSunset from "@/assets/middlesbrough-riverside-sunset-v8.webp.asset.json";
import sunderlandSunset from "@/assets/sunderland-stadium-sunset-v4.png.asset.json";
import leedsEllandRoad from "@/assets/leeds-elland-road-v4.png.asset.json";
import newcastleStJames from "@/assets/newcastle-st-james-park-v5.png.asset.json";
import arsenalEmirates from "@/assets/arsenal-emirates-sunset-v4.png.asset.json";
import chelseaStamfordBridge from "@/assets/chelsea-stamford-bridge-v4.png.asset.json";
import manCityEtihad from "@/assets/man-city-etihad-v4.png.asset.json";
import spursStadium from "@/assets/spurs-stadium-dusk-v4.png.asset.json";
import airwolf from "@/assets/airwolf-desert-canyon-v1.png.asset.json";
import dukesOfHazzard from "@/assets/dukes-of-hazzard-v1.png.asset.json";
import callOfDuty from "@/assets/call-of-duty-v1.png.asset.json";
import fawltyTowers from "@/assets/fawlty-towers-v1.png.asset.json";
import lioness from "@/assets/lioness-desert-shadows-v1.png.asset.json";
import manifest from "@/assets/manifest-flight-828-v1.png.asset.json";
import paperboy from "@/assets/paperboy-v1.png.asset.json";
import desertStrike from "@/assets/desert-strike-v1.png.asset.json";
import lemmings from "@/assets/lemmings-v1.png.asset.json";
import arsenalTv from "@/assets/arsenal-emirates-sunset-v5.jpg.asset.json";
import chelseaTv from "@/assets/chelsea-stamford-bridge-v5.jpg.asset.json";
import leedsTv from "@/assets/leeds-elland-road-v5.jpg.asset.json";
import manCityTv from "@/assets/man-city-etihad-v5.jpg.asset.json";
import newcastleTv from "@/assets/newcastle-st-james-park-v6.jpg.asset.json";
import sunderlandTv from "@/assets/sunderland-stadium-sunset-v5.jpg.asset.json";
import spursTv from "@/assets/spurs-stadium-dusk-v5.jpg.asset.json";
import callOfDutyTv from "@/assets/call-of-duty-v2.jpg.asset.json";
import desertStrikeTv from "@/assets/desert-strike-v2.jpg.asset.json";
import lemmingsTv from "@/assets/lemmings-v2.jpg.asset.json";
import paperboyTv from "@/assets/paperboy-v2.jpg.asset.json";
import animeFuji from "@/assets/anime-heroes-fuji-v1.jpg.asset.json";
import animeFujiSunset from "@/assets/anime-heroes-fuji-sunset-v1.jpg.asset.json";
import samuraiPanda from "@/assets/samurai-panda-sunset-v1.jpg.asset.json";
import joyfulCat from "@/assets/joyful-cat-cherry-blossoms-v1.jpg.asset.json";
import seasideFriends from "@/assets/seaside-friends-v1.jpg.asset.json";
import woodlandFriends from "@/assets/woodland-friends-v1.jpg.asset.json";
import cannonFodder from "@/assets/cannon-fodder-v1.jpg.asset.json";
import sensibleSoccer from "@/assets/sensible-soccer-v1.jpg.asset.json";
import theTraitors from "@/assets/the-traitors-v1.jpg.asset.json";
import cannonFodderUpdated from "@/assets/cannon-fodder-v2.jpg.asset.json";
import sensibleSoccerUpdated from "@/assets/sensible-soccer-v2.jpg.asset.json";
import spittingImage from "@/assets/spitting-image-v1.jpg.asset.json";
import onlyFoolsAndHorses from "@/assets/only-fools-and-horses-v1.jpg.asset.json";
import onlyFoolsAndHorsesUpdated from "@/assets/only-fools-and-horses-v2.jpg.asset.json";
import smokeyAndTheBandit from "@/assets/smokey-and-the-bandit-v1.jpg.asset.json";
import massimoMaccarone from "@/assets/massimo-maccarone-v1.jpg.asset.json";
import middlesbroughCarlingCup from "@/assets/middlesbrough-carling-cup-v1.jpg.asset.json";
import barbiePinkSunset from "@/assets/barbie-pink-sunset-v2.jpg.asset.json";

// Dashboard thumbnails use the asset directly; players keep their trusted website addresses.
const themePictures: Record<string, string> = {
  "barbie-pink-sunset-v2.jpg": barbiePinkSunset.url,
  "middlesbrough-carling-cup-v1.jpg": middlesbroughCarlingCup.url,
  "massimo-maccarone-v1.jpg": massimoMaccarone.url,
  "smokey-and-the-bandit-v1.jpg": smokeyAndTheBandit.url,
  "spitting-image-v1.jpg": spittingImage.url,
  "only-fools-and-horses-v2.jpg": onlyFoolsAndHorsesUpdated.url,
  "only-fools-and-horses-v1.jpg": onlyFoolsAndHorses.url,
  "cannon-fodder-v2.jpg": cannonFodderUpdated.url,
  "sensible-soccer-v2.jpg": sensibleSoccerUpdated.url,
  "the-traitors-v1.jpg": theTraitors.url,
  "cannon-fodder-v1.jpg": cannonFodder.url,
  "sensible-soccer-v1.jpg": sensibleSoccer.url,
  "seaside-friends-v1.jpg": seasideFriends.url,
  "woodland-friends-v1.jpg": woodlandFriends.url,
  "samurai-panda-sunset-v1.jpg": samuraiPanda.url,
  "joyful-cat-cherry-blossoms-v1.jpg": joyfulCat.url,
  "anime-heroes-fuji-v1.jpg": animeFuji.url,
  "anime-heroes-fuji-sunset-v1.jpg": animeFujiSunset.url,
  "paperboy-v2.jpg": paperboyTv.url,
  "lemmings-v2.jpg": lemmingsTv.url,
  "desert-strike-v2.jpg": desertStrikeTv.url,
  "call-of-duty-v2.jpg": callOfDutyTv.url,
  "spurs-stadium-dusk-v5.jpg": spursTv.url,
  "sunderland-stadium-sunset-v5.jpg": sunderlandTv.url,
  "newcastle-st-james-park-v6.jpg": newcastleTv.url,
  "man-city-etihad-v5.jpg": manCityTv.url,
  "leeds-elland-road-v5.jpg": leedsTv.url,
  "chelsea-stamford-bridge-v5.jpg": chelseaTv.url,
  "arsenal-emirates-sunset-v5.jpg": arsenalTv.url,
  "lemmings-v1.png": lemmings.url,
  "desert-strike-v1.png": desertStrike.url,
  "paperboy-v1.png": paperboy.url,
  "manifest-flight-828-v1.png": manifest.url,
  "lioness-desert-shadows-v1.png": lioness.url,
  "fawlty-towers-v1.png": fawltyTowers.url,
  "call-of-duty-v1.png": callOfDuty.url,
  "dukes-of-hazzard-v1.png": dukesOfHazzard.url,
  "airwolf-desert-canyon-v1.png": airwolf.url,
  "spurs-stadium-dusk-v4.png": spursStadium.url,
  "man-city-etihad-v4.png": manCityEtihad.url,
  "chelsea-stamford-bridge-v4.png": chelseaStamfordBridge.url,
  "arsenal-emirates-sunset-v4.png": arsenalEmirates.url,
  "newcastle-st-james-park-v5.png": newcastleStJames.url,
  "leeds-elland-road-v4.png": leedsEllandRoad.url,
  "sunderland-stadium-sunset-v4.png": sunderlandSunset.url,
  "middlesbrough-riverside-sunset-v8.webp": middlesbroughSunset.url,
  "middlesbrough-anniversary-v7.webp": middlesbrough.url,
  "paddy-the-baddy-soft-v2.webp": paddy.url,
  "lando-and-lewis-soft-v2.webp": lando.url,
  "moses-itauma-soft-v1.webp": moses.url,
  "juninho-paulista-soft-v1.webp": juninho.url,
  "speedway-grand-prix-soft-v1.webp": speedway.url,
  "cosmic-wave-soft-v1.webp": cosmicWave.url,
  "red-waves-soft-v1.webp": redWaves.url,
  "pink-sparkle-wave-soft-v2.webp": pinkSparkleWave.url,
  "blush-pink-waves-soft-v2.webp": blushPinkWaves.url,
  "ocean-blue-waves-soft-v1.webp": oceanBlueWaves.url,
  "gold-bronze-waves-soft-v1.webp": goldBronzeWaves.url,
  "red-cream-waves-soft-v1.webp": redCreamWaves.url,
  "santa-claus-soft-v1.webp": santaClaus.url,
  "mobland-soft-v1.webp": mobland.url,
  "bluey-soft-v1.webp": bluey.url,
  "the-italian-job-soft-v2.webp": italianJob.url,
  "st-andrews-day-full-v2.webp": stAndrews.url,
  "st-patricks-day-full-v2.webp": stPatricks.url,
  "st-davids-day-full-v2.webp": stDavids.url,
  "st-georges-day-full-v2.webp": stGeorges.url,
};

type Theme = { id: string; name: string; grp: string; image_path: string; enabled: boolean; sort: number };

/** Owner-only list of BM Player home-screen themes: switch off or delete any of them. */
export function PlayerThemesSection() {
  const [items, setItems] = useState<Theme[] | null>(null);
  const load = () => void supabase.from("player_themes").select("id, name, grp, image_path, enabled, sort").order("sort").then(({ data, error }) => {
    if (error) toast.error("Couldn't load themes"); setItems(data ?? []);
  });
  useEffect(load, []);

  const toggle = async (t: Theme, on: boolean) => {
    const { error } = await supabase.from("player_themes").update({ enabled: on }).eq("id", t.id);
    if (error) { toast.error("Couldn't save"); return; }
    setItems((l) => l?.map((x) => x.id === t.id ? { ...x, enabled: on } : x) ?? null);
    toast.success(on ? `${t.name} is offered again` : `${t.name} switched off`);
  };
  const remove = async (t: Theme) => {
    if (!confirm(`Delete the ${t.name} theme? Anyone using it goes back to the normal look.`)) return;
    const { error } = await supabase.from("player_themes").delete().eq("id", t.id);
    if (error) { toast.error("Couldn't delete"); return; }
    setItems((l) => l?.filter((x) => x.id !== t.id) ?? null);
    toast.success(`${t.name} deleted`);
  };

  if (!items) return <p className="text-sm text-muted-foreground">Loading themes…</p>;
  return <section className="space-y-4">
    <p className="text-sm text-muted-foreground">Customers pick these in BM Player › Settings › Theme. Switched-off or deleted themes disappear from the apps within a few minutes, and anyone using one goes back to the normal look.</p>
    {items.length === 0 && <p className="text-sm text-muted-foreground">No themes left.</p>}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((t) => <div key={t.id} className="overflow-hidden rounded-xl border border-border bg-surface">
        <img src={themePictures[t.image_path] ?? `/player-themes/${t.image_path}`} alt={`${t.name} theme picture`} loading="lazy" className={"aspect-video w-full object-cover" + (t.enabled ? "" : " opacity-40 grayscale")} />
        <div className="flex items-center gap-3 p-3">
          <div className="min-w-0 flex-1"><p className="truncate font-semibold">{t.name}</p><p className="text-xs text-muted-foreground">{t.grp} · {t.enabled ? "On" : "Off"}</p></div>
          <Switch aria-label={`Offer ${t.name}`} checked={t.enabled} onCheckedChange={(v) => void toggle(t, v)} />
          <Button size="icon" variant="outline" aria-label={`Delete ${t.name}`} onClick={() => void remove(t)}><Trash2 /></Button>
        </div>
      </div>)}
    </div>
  </section>;
}
