import { Apple, Download } from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useIsDemoAccount } from "@/hooks/use-demo-account";
import { DesktopPlayerInstallSteps } from "./DesktopPlayerInstallSteps";

export function MacPlayerDownload() {
  const isDemo = useIsDemoAccount();
  const [started, setStarted] = useState(false);
  const release = useQuery({
    queryKey: ["mac-player-release"],
    queryFn: async () => {
      const response = await fetch("/api/public/player-mac?info=1");
      if (!response.ok) throw new Error("Download unavailable");
      return response.json() as Promise<{ version: string; bytes: number }>;
    },
    enabled: !isDemo,
    staleTime: 60_000,
  });
  return <div className="grid w-full gap-4 sm:grid-cols-2">
    <article className="rounded-lg border border-border bg-surface/90 p-5 shadow-sm backdrop-blur">
      <div className="mb-4 flex items-center gap-3">
        <Apple className="size-9 shrink-0 text-primary" />
        <div><h2 className="font-display text-xl font-bold">BM Player</h2><p className="text-sm text-muted-foreground">macOS 12 or newer · Apple Silicon &amp; Intel</p></div>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">Live TV, films and series with playback inside BM Player.</p>
      {release.data && <p className="mb-3 text-xs text-muted-foreground">Version {release.data.version} · {Math.round(release.data.bytes / 1_000_000)} MB download</p>}
      {isDemo ? <Button disabled size="sm"><Download className="size-4" />Demo — download unavailable</Button> : !release.data ? <Button disabled size="sm"><Download className="size-4" />{release.isError ? "Download unavailable" : "Loading download…"}</Button> : started ? <DesktopPlayerInstallSteps platform="mac" version={release.data.version} /> : <Button size="sm" onClick={() => setStarted(true)}><Download className="size-4" />Install BM Player</Button>}
      <p className="mt-3 text-xs text-muted-foreground">First time only: right-click BM Player and choose Open, then Open again.</p>
    </article>
    <article className="rounded-lg border border-border bg-surface/90 p-5 shadow-sm backdrop-blur">
      <h3 className="font-display text-base font-bold">Your Mac needs</h3>
      <ul className="mt-3 space-y-2 text-sm text-foreground">
        <li>macOS 12 (Monterey) or newer</li>
        <li>Apple Silicon (M1 or newer) or an Intel Mac</li>
        <li>4 GB of memory — 8 GB if you use multi-screen</li>
        <li>About 500 MB of free space once unzipped</li>
        <li>Broadband: 15 Mbps for HD, 25 Mbps for 4K</li>
      </ul>
    </article>
  </div>;
}
