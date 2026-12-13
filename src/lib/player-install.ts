/** Android/Amazon BM Player guide: the app itself is downloaded on the Device, with no installer app in between. */
export type PlayerInstallMethod = "downloader" | "filemanager";

export const PLAYER_INSTALL_APP_NAME = "BM Player";

export const DOWNLOADER_PARTS = [
  { id: "manager", label: "Get Downloader", next: "It's on my Device — next" },
  { id: "allow", label: "Allow unknown apps", next: "It's switched on — next" },
  { id: "send", label: "Download BM Player", next: "It's downloaded — next" },
  { id: "install", label: "Install BM Player", next: "It's installed — next" },
] as const;

/** Any sign that the Device asked for the file: the wizard never moves past the download part without one. */
export function playerDownloadSeen(transfer: { status: string | null; downloads: number } | null | undefined): boolean {
  return !!transfer && (transfer.downloads > 0 || transfer.status === "downloading" || transfer.status === "completed" || transfer.status === "incomplete");
}

export function playerDownloadFinished(transfer: { status: string | null } | null | undefined): boolean {
  return transfer?.status === "completed";
}

/** Next stays locked on the download part until the Device has started the download. */
export function playerPartLocked(partId: string, downloadSeen: boolean): boolean {
  return partId === "send" && !downloadSeen;
}

/** Download reports may advance only the currently visible download part. */
export function playerNextPart(partId: string, part: number, finished: boolean): number {
  return partId === "send" && finished ? part + 1 : part;
}

/** The shortest address to type with a remote: bmsupport.uk/4839201 */
export function playerDownloaderAddress(token: string, host = "bmsupport.uk"): string {
  return `${host}/${token}`;
}
