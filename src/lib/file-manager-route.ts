/** Amazon Fire TV-only BM Player route; a future Google Play route gets its own separate guide. */
export const FILE_MANAGER_ROUTE_KEY = "file_manager_route";

export type FileManagerRoute = { enabled: boolean; fileManagerUrl: string; fileCommanderUrl: string };

export const FILE_MANAGER_PARTS = [
  { id: "manager", label: "Get BM Support File Manager", next: "It's on my Device — next" },
  { id: "commander", label: "Get Total Commander or X-plore", next: "It's on my Device — next" },
  { id: "developer", label: "Turn on developer options", next: "It's turned on — next" },
  { id: "allow", label: "Allow unknown apps", next: "I've checked this — next" },
  { id: "send", label: "Download BM Player", next: "It's downloaded — next" },
  { id: "install", label: "Install and open BM Player", next: "It's asking for my PIN — next" },
  { id: "pin", label: "Enter your website PIN", next: "PIN accepted — next" },
] as const;
export type FileManagerPartId = (typeof FILE_MANAGER_PARTS)[number]["id"];

export const EMPTY_FILE_MANAGER_ROUTE: FileManagerRoute = { enabled: false, fileManagerUrl: "", fileCommanderUrl: "" };

/** Only https Amazon store pages are accepted as listing addresses. */
export function isAmazonListingUrl(raw: string): boolean {
  try {
    const u = new URL(raw.trim());
    return u.protocol === "https:" && /(^|\.)amazon\.[a-z.]+$/i.test(u.hostname);
  } catch { return false; }
}

export function parseFileManagerRoute(value: unknown): FileManagerRoute {
  const v = (value ?? {}) as Partial<FileManagerRoute>;
  return {
    enabled: v.enabled === true,
    fileManagerUrl: typeof v.fileManagerUrl === "string" ? v.fileManagerUrl : "",
    fileCommanderUrl: typeof v.fileCommanderUrl === "string" ? v.fileCommanderUrl : "",
  };
}

/** Customers see the route only when it's switched on and both Amazon listings are set. */
export function fileManagerRouteReady(r: FileManagerRoute): boolean {
  return r.enabled && isAmazonListingUrl(r.fileManagerUrl) && isAmazonListingUrl(r.fileCommanderUrl);
}
