import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { saveFileManagerRoute, useFileManagerRoute } from "@/hooks/use-file-manager-route";
import { isAmazonListingUrl } from "@/lib/file-manager-route";

/** Owner Tools: switch on the File Commander install route once Amazon approves BM Support File Manager. */
export function FileManagerRouteSettings() {
  const route = useFileManagerRoute();
  const [fm, setFm] = useState(route.fileManagerUrl);
  const [fc, setFc] = useState(route.fileCommanderUrl);
  useEffect(() => { setFm(route.fileManagerUrl); setFc(route.fileCommanderUrl); }, [route.fileManagerUrl, route.fileCommanderUrl]);
  const urlsOk = isAmazonListingUrl(fm) && isAmazonListingUrl(fc);
  const save = (enabled: boolean) => saveFileManagerRoute({ enabled, fileManagerUrl: fm.trim(), fileCommanderUrl: fc.trim() })
    .then(() => toast.success("Saved")).catch(() => toast.error("Couldn't save that setting"));
  return <div className="space-y-3 border-b border-border/70 pb-5">
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="font-semibold text-foreground">File Commander route on Direct Install</p>
        <p className="text-xs text-muted-foreground">Turn on once Amazon approves BM Support File Manager. Needs both Amazon listing addresses.</p>
      </div>
      <Switch className="shrink-0" checked={route.enabled} disabled={!route.enabled && !urlsOk} onCheckedChange={(v) => void save(v)} aria-label="Show the File Commander route" />
    </div>
    <div className="grid gap-2 sm:grid-cols-2">
      <Input value={fm} onChange={(e) => setFm(e.target.value)} placeholder="BM Support File Manager Amazon page (https://www.amazon.co.uk/dp/…)" aria-label="BM Support File Manager Amazon page" />
      <Input value={fc} onChange={(e) => setFc(e.target.value)} placeholder="File Commander Amazon page (https://www.amazon.co.uk/dp/…)" aria-label="File Commander Amazon page" />
    </div>
    {(fm || fc) && !urlsOk && <p className="text-xs text-destructive">Both must be https Amazon page addresses.</p>}
    <Button size="sm" variant="outline" disabled={!urlsOk && route.enabled} onClick={() => void save(route.enabled && urlsOk)}>Save addresses</Button>
  </div>;
}
