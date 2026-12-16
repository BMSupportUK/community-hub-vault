/** Android/Amazon BM Player guide: the app itself is downloaded on the Device, with no installer app in between. */
export type PlayerInstallMethod = "downloader" | "filemanager";

export const PLAYER_INSTALL_APP_NAME = "BM Player";

/** Only confirmed Android/Amazon links belonging to the selected profile qualify. */
export function playerInstallLinkedDevices<T extends { platform: string; linked_at: string | null; credential_id: string | null; iptv_username: string | null }>(
  devices: T[], profile: { id: string; login: string | null } | null,
): T[] {
  if (!profile) return [];
  return devices.filter((device) => ["android", "firetv"].includes(device.platform)
    && Boolean(device.linked_at && device.iptv_username?.trim())
    && (device.credential_id ? device.credential_id === profile.id
      : Boolean(profile.login?.trim()) && device.iptv_username?.trim() === profile.login?.trim()));
}

export function playerInstallSubscriptionActive(expiryAt: string | null, now = Date.now()): boolean {
  return expiryAt !== null && Date.parse(expiryAt) > now;
}

export const DOWNLOADER_PARTS = [
  { id: "manager", label: "Get Downloader", next: "It's on my Device — next" },
  { id: "developer", label: "Turn on developer options", next: "It's turned on — next" },
  { id: "allow", label: "Allow unknown apps", next: "I've checked this — next" },
  { id: "access", label: "Let Downloader save files", next: "I pressed Allow — next" },
  { id: "send", label: "Download BM Player", next: "It's downloaded — next" },
  { id: "install", label: "Install and open BM Player", next: "It's asking for my PIN — next" },
  { id: "pin", label: "Enter your website PIN", next: "PIN accepted — next" },
] as const;

/** Any sign that the Device asked for the file: the wizard never moves past the download part without one. */
export function playerDownloadSeen(transfer: { status: string | null; downloads: number } | null | undefined): boolean {
  return !!transfer && (transfer.downloads > 0 || transfer.status === "downloading" || transfer.status === "completed" || transfer.status === "incomplete");
}

export function playerDownloadFinished(transfer: { status: string | null } | null | undefined): boolean {
  return transfer?.status === "completed";
}

/** Next stays locked on the download part until the download has started, and on the PIN part until BM Player on the Device accepted the website PIN. */
export function playerPartLocked(partId: string, downloadSeen: boolean, pinAccepted = true): boolean {
  return (partId === "pin" && !pinAccepted) || (partId === "send" && !downloadSeen);
}

/** Reports advance only the visible part they belong to: a finished download the download part, BM Player opening the install part, an accepted PIN the PIN part. */
export function playerNextPart(partId: string, part: number, finished: boolean, pinAccepted = false, opened = false): number {
  return (partId === "send" && finished) || (partId === "install" && opened) || (partId === "pin" && pinAccepted) ? part + 1 : part;
}

/** The shortest address to type with a remote: bmsupport.uk/4839201 */
export function playerDownloaderAddress(token: string, host = "bmsupport.uk"): string {
  return `${host}/${token}`;
}

const TV_PLATFORMS = new Set(["android", "firetv", "phone"]);

/** Same internet connection: identical address, or the same IPv6 home network (first four groups). */
export function sameConnection(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  const x = a.trim().toLowerCase();
  const y = b.trim().toLowerCase();
  if (x === y) return true;
  const net = (ip: string) => {
    const groups = ip.split(":");
    const head = groups.slice(0, 4);
    return groups.length >= 5 && head.every((g) => g.length > 0) ? head.join(":") : null;
  };
  const nx = net(x);
  return nx !== null && nx === net(y);
}

/**
 * BM Player counts as opened for this customer's guide when a brand-new Android/Amazon player first
 * registered after their personal download began, from the connection that downloaded it.
 * Presentation-only: it never links a Device or grants anything.
 */
export function playerOpenedAfterDownload(
  download: { ip: string | null; startedAt: string | null },
  devices: { ip: string | null; createdAt: string; platform: string }[],
): boolean {
  const started = download.startedAt ? Date.parse(download.startedAt) : NaN;
  if (!download.ip || Number.isNaN(started)) return false;
  return devices.some((d) => TV_PLATFORMS.has(d.platform) && Date.parse(d.createdAt) >= started && sameConnection(d.ip, download.ip));
}
