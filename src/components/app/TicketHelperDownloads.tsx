import { type ReactNode, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Download, Monitor, Smartphone } from "lucide-react";
import QRCode from "react-qr-code";

/** Presentation only: switching tabs never confirms or resets ticket setup. */
export function TicketHelperSetupTabs({ children }: { children: ReactNode }) {
  const [downloads, setDownloads] = useState(false);
  const id = useId();
  return <div className="space-y-5">
    <div role="tablist" aria-label="Remote setup options" className="flex flex-wrap gap-2">
      <button type="button" role="tab" id={`${id}-setup-tab`} aria-controls={`${id}-setup`} aria-selected={!downloads} onClick={() => setDownloads(false)} className={`rounded-lg border px-4 py-2 text-sm font-semibold ${!downloads ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground"}`}>Setup steps</button>
      <button type="button" role="tab" id={`${id}-downloads-tab`} aria-controls={`${id}-downloads`} aria-selected={downloads} onClick={() => setDownloads(true)} className={`rounded-lg border px-4 py-2 text-sm font-semibold ${downloads ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground"}`}><Download className="mr-2 inline size-4" />Helper Activator downloads</button>
    </div>
    <div id={`${id}-setup`} role="tabpanel" aria-labelledby={`${id}-setup-tab`} hidden={downloads}>{children}</div>
    <div id={`${id}-downloads`} role="tabpanel" aria-labelledby={`${id}-downloads-tab`} hidden={!downloads}><TicketHelperDownloads /></div>
  </div>;
}

const ANDROID_HELPER_URL = "https://bmsupport.uk/api/public/helper-activator/android";

export function TicketHelperDownloads() {
  return <section className="mx-auto max-w-6xl space-y-5 text-foreground">
    <header className="space-y-2">
      <h2 className="flex items-center gap-2 text-2xl font-bold"><Monitor className="size-6 shrink-0" />Activate BM Remote Helper</h2>
      <p className="text-sm text-muted-foreground">Download the separate Helper Activator onto your computer or Android phone, not onto your Device. It prepares your Device for staff remote control without an Installer PIN or website code.</p>
    </header>
    <div className="grid gap-4 md:grid-cols-3">
      <article className="flex flex-col space-y-3 rounded-xl border border-border bg-card p-5">
        <h3 className="text-lg font-semibold">Windows</h3>
        <p className="text-sm text-muted-foreground">Windows 10 / 11 · 64-bit · version 1.0.0</p>
        <Button asChild className="w-full"><a href="/api/public/helper-activator/windows" download="BM-Helper-Activator-1.0.0-Windows.exe"><Download className="mr-2 size-4" />Download for Windows</a></Button>
        <p className="text-xs text-muted-foreground">Unsigned: Windows may show an unknown-publisher warning. Check the file is from BM Support; choose More info → Run anyway if you trust it.</p>
      </article>
      <article className="flex flex-col space-y-3 rounded-xl border border-border bg-card p-5">
        <h3 className="text-lg font-semibold">Mac</h3>
        <p className="text-sm text-muted-foreground">macOS 12 or later · Intel and Apple Silicon · version 1.0.0</p>
        <Button asChild className="w-full"><a href="/api/public/helper-activator/mac" download="BM-Helper-Activator-1.0.0-Mac-universal.zip"><Download className="mr-2 size-4" />Download for Mac</a></Button>
        <p className="text-xs text-muted-foreground">Extract the ZIP, then right-click BM Helper Activator → Open on first use. Not Apple-notarised; managed Macs may block it. Do not disable system security.</p>
      </article>
      <article className="flex flex-col space-y-3 rounded-xl border border-border bg-card p-5">
        <h3 className="flex items-center gap-2 text-lg font-semibold"><Smartphone className="size-5 shrink-0" />Android phone</h3>
        <p className="text-sm text-muted-foreground">Android 7 or later · version 1.0.0</p>
        <div className="mx-auto rounded-lg bg-white p-3"><QRCode value={ANDROID_HELPER_URL} size={176} level="M" role="img" aria-label="QR code to download BM Helper Activator for Android" /></div>
        <p className="text-center text-sm text-muted-foreground">Scan with your Android phone’s camera to download the Helper Activator.</p>
        <Button asChild variant="outline" className="w-full"><a href="/api/public/helper-activator/android" download="BM-Helper-Activator-1.0.0-Android.apk"><Download className="mr-2 size-4" />Download on this phone</a></Button>
      </article>
    </div>
    <div className="space-y-3 rounded-xl border border-border bg-card p-5 text-sm">
      <h3 className="text-lg font-semibold">After downloading</h3>
      <ol className="list-decimal space-y-2 pl-5">
        <li>Keep your phone or computer and Device on the same home Wi-Fi network.</li>
        <li>Open BM Helper Activator, select your Device type and follow its debugging instructions.</li>
        <li>Find or enter your Device’s address, press Activate BM Remote Helper, and approve debugging on the Device.</li>
        <li>When the app verifies control, BM Remote Helper opens on your Device. Read its six-digit code to staff, then approve screen sharing when asked.</li>
      </ol>
      <p className="text-muted-foreground">Downloading does not confirm this ticket’s setup or start a staff connection. Keep your ticket open and tell staff you are using Helper Activator. The existing Setup steps remain available.</p>
    </div>
  </section>;
}