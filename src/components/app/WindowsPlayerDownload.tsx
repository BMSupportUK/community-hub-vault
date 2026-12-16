import { Download, Monitor } from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useIsDemoAccount } from "@/hooks/use-demo-account";
import { DesktopPlayerInstallSteps } from "./DesktopPlayerInstallSteps";

export function WindowsPlayerDownload() {
  const isDemo = useIsDemoAccount();
  const [started, setStarted] = useState(false);
  const release = useQuery({
    queryKey: ["windows-player-release"],
    queryFn: async () => {
      const response = await fetch("/api/public/player-windows?info=1");
      if (!response.ok) throw new Error("Installer unavailable");
      return response.json() as Promise<{ version: string; bytes: number }>;
    },
    enabled: !isDemo,
    staleTime: 60_000,
  });
  return <div className="grid w-full gap-4 sm:grid-cols-2">
    <article className="rounded-lg border border-border bg-surface/90 p-5 shadow-sm backdrop-blur">
      <div className="mb-4 flex items-center gap-3">
        <Monitor className="size-9 shrink-0 text-primary" />
        <div><h2 className="font-display text-xl font-bold">BM Player</h2><p className="text-sm text-muted-foreground">Windows 10 / 11 · 64-bit</p></div>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">Live TV, films and series with playback inside BM Player.</p>
      {release.data && <p className="mb-3 text-xs text-muted-foreground">Version {release.data.version} · {Math.round(release.data.bytes / 1_000_000)} MB</p>}
      {isDemo ? <Button disabled size="sm"><Download className="size-4" />Demo — download unavailable</Button> : !release.data ? <Button disabled size="sm"><Download className="size-4" />{release.isError ? "Download unavailable" : "Loading download…"}</Button> : started ? <DesktopPlayerInstallSteps platform="windows" version={release.data.version} /> : <Button size="sm" onClick={() => setStarted(true)}><Download className="size-4" />Install BM Player</Button>}
      <p className="mt-3 text-xs text-muted-foreground">Unsigned installer. Windows may show a security warning — choose More info, then Run anyway.</p>
    </article>
    <article className="rounded-lg border border-border bg-surface/90 p-5 shadow-sm backdrop-blur">
      <h3 className="font-display text-base font-bold">Your PC needs</h3>
      <ul className="mt-3 space-y-2 text-sm text-foreground">
        <li>Windows 10 or Windows 11, 64-bit</li>
        <li>4 GB of memory — 8 GB if you use multi-screen</li>
        <li>About 400 MB of free space once installed</li>
        <li>Broadband: 15 Mbps for HD, 25 Mbps for 4K</li>
      </ul>
    </article>
  </div>;
}