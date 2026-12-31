import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, RotateCw } from "lucide-react";
import { openSportsGuidePdf } from "@/lib/sports-guide-pdf.functions";
import { MobilePdfViewer } from "@/components/app/MobilePdfViewer";
import { Button } from "@/components/ui/button";

export function SportsGuidePdfReader() {
  const open = useServerFn(openSportsGuidePdf);
  const [data, setData] = useState<Uint8Array | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    setData(null); setError(false);
    void open().then(async (result) => {
      if (controller.signal.aborted) return;
      setCheckedAt(result.checkedAt);
      const response = await fetch(result.url, { signal: controller.signal });
      if (!response.ok) throw new Error("Guide unavailable");
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (!controller.signal.aborted) setData(bytes);
    }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [open, attempt]);
  return <section aria-label="Private BM Sports Channel Finder" className="flex h-[75dvh] min-h-80 w-full min-w-0 flex-col" onContextMenu={(event) => event.preventDefault()}>
    {checkedAt && <p className="mb-3 text-sm text-muted-foreground">Last checked: {new Date(checkedAt).toLocaleString("en-GB", { timeZone: "Europe/London" })} (UK time)</p>}
    {error ? <div className="flex h-full flex-col items-center justify-center gap-4 text-muted-foreground"><p>This guide could not be opened.</p><Button variant="outline" onClick={() => setAttempt((n) => n + 1)}><RotateCw /> Try again</Button></div>
      : data ? <MobilePdfViewer data={data} title="BM Sports Channel Finder" paginated searchable />
      : <div className="grid h-full place-items-center text-muted-foreground"><Loader2 className="size-6 animate-spin" aria-label="Opening sports guide" /></div>}
  </section>;
}