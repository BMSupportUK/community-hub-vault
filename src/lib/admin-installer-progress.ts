import { ADMIN_ISSUE_TTL_MS } from "./enabler-handoff";

export function issuedCodeVisible(row: { createdAt: string; expiresAt: string }, now = Date.now()) {
  return now < Math.min(Date.parse(row.expiresAt), Date.parse(row.createdAt) + ADMIN_ISSUE_TTL_MS);
}

export function installerStages(row: {
  installer: "direct" | "enabler"; purpose: "install" | "support";
  pinLoggedIn: boolean; signedInAt: string | null; permissionAt: string | null;
  usedAt: string | null; completedAt: string | null;
}) {
  const stages = [{ label: "Signed in", done: !!row.signedInAt || row.pinLoggedIn }];
  if (row.installer === "direct") stages.push({ label: "Unknown apps allowed", done: !!row.permissionAt });
  stages.push({ label: "Website code entered", done: !!row.usedAt });
  stages.push({ label: row.purpose === "support" ? "Sharing setup ready" : "Apps installed", done: !!row.completedAt });
  return stages;
}