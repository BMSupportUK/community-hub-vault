/** Calendar timing is independent of the viewer's device timezone. */
export function isPortalChristmas(date: Date): boolean {
  if (!Number.isFinite(date.getTime())) return false;
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", month: "2-digit" }).format(date) === "12";
}

export function portalSnowRunning(active: boolean, paused: boolean, reducedMotion: boolean, visible: boolean): boolean {
  return active && !paused && !reducedMotion && visible;
}