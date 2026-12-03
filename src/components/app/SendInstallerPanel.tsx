import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { AccountEnablerPinSettings } from "@/components/app/AccountEnablerPinSettings";
import { Monitor, Smartphone, Tv, Wifi } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TV_ENABLER_URL } from "@/components/app/TvEnablerPanel";

export const WINDOWS_ENABLER_URL = "https://bmsupport.uk/api/public/tv-enabler-windows";
export const MAC_ENABLER_URL = "https://bmsupport.uk/api/public/tv-enabler-mac";

export const DEBUG_STEPS = {
  amazon: [
    "Settings › My Fire TV › About: click the device name 7 times until it says you're a developer.",
    "Back to My Fire TV › Developer options: switch ADB debugging ON.",
    "Find the TV's address under My Fire TV › About › Network (it looks like 192.168.1.23).",
  ],
  android: [
    "Settings › System › About: click Android TV OS build 7 times until it says you're a developer.",
    "Settings › System › Developer options: switch Network debugging (or Wireless debugging) ON.",
    "Find the TV's address under Settings › Network & Internet › your Wi-Fi.",
  ],
} as const;

/** Install Guides tab: new customers get BM Direct Install onto the TV from their phone or PC over home Wi-Fi. */
export function SendInstallerPanel() {
  const [tv, setTv] = useState<keyof typeof DEBUG_STEPS>("amazon");
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    QRCode.toDataURL(TV_ENABLER_URL, { width: 400, margin: 1 }).then(setQr).catch(() => setQr(null));
  }, []);

  return (
    <div className="w-full max-w-4xl space-y-4 rounded-lg border border-border bg-surface/80 p-5 backdrop-blur sm:p-7">
      <div>
        <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-foreground">
          <Tv className="size-6 shrink-0 text-primary" /> Get the installer on your Device
        </h2>
        <p className="mt-2 text-muted-foreground">
          No apps needed on the TV. Your phone, Windows computer or Mac sends our installer to the TV over your home Wi-Fi.
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="TV type">
        <Button variant={tv === "amazon" ? "default" : "outline"} onClick={() => setTv("amazon")}>Fire TV</Button>
        <Button variant={tv === "android" ? "default" : "outline"} onClick={() => setTv("android")}>Google / Android TV</Button>
      </div>

      <ol className="space-y-4">
        <li className="rounded-md border border-border bg-background/60 p-4">
          <h3 className="font-semibold text-foreground">1. Turn on debugging on the Device</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {DEBUG_STEPS[tv].map((s) => <li key={s}>{s}</li>)}
          </ul>
        </li>
        <li className="rounded-md border border-border bg-background/60 p-4">
          <h3 className="font-semibold text-foreground">2. Get BM Support Installer</h3>
          <div className="mt-3 grid gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
            {qr ? (
              <img src={qr} alt="QR code to download BM Support Installer for Android phones" width={160} height={160} className="rounded-md bg-card p-2" />
            ) : (
              <div className="size-40 animate-pulse rounded-md bg-muted" />
            )}
            <div className="min-w-0 space-y-3 text-sm text-muted-foreground">
              <p className="flex items-start gap-2"><Smartphone className="mt-0.5 size-4 shrink-0 text-primary" /> Android phone: scan the code with the camera, or <a href={TV_ENABLER_URL} className="text-primary underline">tap here on the phone</a>.</p>
              <p className="flex items-start gap-2"><Monitor className="mt-0.5 size-4 shrink-0 text-primary" /> Windows computer: <a href={WINDOWS_ENABLER_URL} className="text-primary underline">download BM Support Installer for Windows</a>.</p>
              <p className="flex items-start gap-2"><Monitor className="mt-0.5 size-4 shrink-0 text-primary" /> Mac: <a href={MAC_ENABLER_URL} className="text-primary underline">download BM Support Installer for Mac</a>, unzip it, then right-click the app › Open the first time.</p>
              <p>Open BM Support Installer and type this PIN to log in:</p>
              <AccountEnablerPinSettings />
            </div>
          </div>
        </li>
        <li className="rounded-md border border-border bg-background/60 p-4">
          <h3 className="font-semibold text-foreground">3. Press "Send installer to Device"</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Pick your TV (or type its address). When the TV asks, tick <strong>Always allow</strong> and press <strong>Allow</strong>. The installer goes onto the TV and opens by itself — then enter your website code on the TV.
          </p>
        </li>
      </ol>
      <p className="flex items-start gap-2 text-xs text-muted-foreground">
        <Wifi className="mt-0.5 size-4 shrink-0" /> Your phone or computer must be on the same Wi-Fi as the TV. iPhone isn't supported.
      </p>
    </div>
  );
}
