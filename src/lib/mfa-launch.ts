// 2FA counts as done for this open tab/app window. It survives in-tab page
// reloads and full-page links (sessionStorage), but resets when the website or
// installed app is closed and opened fresh.
const KEY = "bm-mfa-launch-complete";
let launchMfaComplete = false;

export function mfaLaunchComplete(): boolean {
  if (launchMfaComplete) return true;
  try {
    if (typeof sessionStorage !== "undefined" && sessionStorage.getItem(KEY) === "1") {
      launchMfaComplete = true;
    }
  } catch {
    /* storage blocked: fall back to module state */
  }
  return launchMfaComplete;
}

export function completeMfaLaunch(): void {
  launchMfaComplete = true;
  try {
    sessionStorage.setItem(KEY, "1");
  } catch {
    /* ignore */
  }
}
