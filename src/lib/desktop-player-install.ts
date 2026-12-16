/** BM Player guides: a website PIN typed into the Windows installer, or on the first opening of the Mac or Android/Amazon app. Pure helpers. */
export type DesktopPlatform = "windows" | "mac";
export const DESKTOP_PIN_LENGTH = 6;
export const DESKTOP_PIN_TTL_MS = 24 * 60 * 60 * 1000;
export const DESKTOP_PIN_OK = "BM-PIN-OK";
export const DESKTOP_PIN_NO = "BM-PIN-NO";
export const DESKTOP_PIN_WAIT = "BM-PIN-WAIT";

export function isDesktopPlatform(value: unknown): value is DesktopPlatform {
  return value === "windows" || value === "mac";
}

/** Android and Amazon share one app, so one platform name covers both. */
export type InstallPinPlatform = DesktopPlatform | "android";
export function isInstallPinPlatform(value: unknown): value is InstallPinPlatform {
  return isDesktopPlatform(value) || value === "android";
}

export function makeDesktopPin(): string {
  const bytes = crypto.getRandomValues(new Uint32Array(DESKTOP_PIN_LENGTH));
  let out = "";
  for (let i = 0; i < DESKTOP_PIN_LENGTH; i++) out += String((bytes[i] ?? 0) % 10);
  return out;
}

/** However it is typed (spaces, dashes), a PIN is exactly six digits. */
export function cleanDesktopPin(value: unknown): string | null {
  const digits = String(value ?? "").replace(/[\s-]/g, "");
  return /^\d{6}$/.test(digits) ? digits : null;
}

/** Only the hash is stored; the platform is part of it so a Windows PIN never opens a Mac install. */
export async function desktopPinHash(platform: InstallPinPlatform, pin: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`bm-desktop-pin:${platform}:${pin}`));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const WINDOWS_PARTS = [
  { id: "download", label: "Download BM Player", next: "It's downloaded — next" },
  { id: "open", label: "Open the installer", next: "It's asking for my PIN — next" },
  { id: "pin", label: "Enter your website PIN", next: "PIN accepted — next" },
] as const;
export const MAC_PARTS = [
  { id: "download", label: "Download BM Player", next: "It's downloaded — next" },
  { id: "open", label: "Open BM Player", next: "It's asking for my PIN — next" },
  { id: "pin", label: "Enter your website PIN", next: "PIN accepted — next" },
] as const;
export function desktopParts(platform: DesktopPlatform) { return platform === "mac" ? MAC_PARTS : WINDOWS_PARTS; }

export type DesktopInstallStatus = { downloaded: boolean; pinAccepted: boolean };

/** Next stays locked on the download part until the website saw the download, and on the PIN part until the PIN was accepted. */
export function desktopPartLocked(partId: string, status: DesktopInstallStatus): boolean {
  return (partId === "download" && !status.downloaded) || (partId === "pin" && !status.pinAccepted);
}

/** Reports move on only the visible part they belong to; an accepted PIN finishes the guide from any later part. */
export function desktopNextPart(partId: string, part: number, status: DesktopInstallStatus): number {
  if (partId === "download" && status.downloaded) return part + 1;
  if (partId === "pin" && status.pinAccepted) return part + 1;
  return part;
}
