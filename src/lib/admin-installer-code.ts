import { z } from "zod";
import { ADMIN_ISSUE_TTL_MS } from "./enabler-handoff";
import { DIRECT_PIN_EXPIRES_AT } from "./direct-install";

export const adminInstallerCodeSchema = z.object({
  name: z.string().trim().min(1, "Type the person's reference name.").max(120),
  device: z.enum(["amazon", "android"]),
  purpose: z.enum(["install", "support"]),
  installer: z.enum(["direct", "enabler", "player"]).default("enabler"),
  appPaths: z.array(z.string().regex(/^\/api\/public\/tv-install-apk\/[0-9a-f-]{36}$/)).max(40),
}).superRefine((data, ctx) => {
  if (data.installer !== "player" && data.purpose === "install" && !data.appPaths.length) ctx.addIssue({ code: "custom", path: ["appPaths"], message: "Tick at least one app to install." });
  if (data.installer === "player" && data.purpose !== "install") ctx.addIssue({ code: "custom", path: ["purpose"], message: "BM Player download only installs BM Player." });
  if (data.installer === "direct" && data.purpose !== "install") ctx.addIssue({ code: "custom", path: ["purpose"], message: "BM Direct Install only installs apps." });
});

export function adminInstallerPinTtl(installer: "direct" | "enabler") {
  return installer === "direct" ? Date.parse(DIRECT_PIN_EXPIRES_AT) - Date.now() : ADMIN_ISSUE_TTL_MS;
}

export async function requireAdminInstallerAccess(sb: { rpc: (fn: "has_role", args: { _user_id: string; _role: "admin" | "management" }) => PromiseLike<{ data: boolean | null; error?: unknown }> }, userId: string) {
  const roles = await Promise.all([sb.rpc("has_role", { _user_id: userId, _role: "admin" }), sb.rpc("has_role", { _user_id: userId, _role: "management" })]);
  if (roles.some((r) => !r.error && r.data === true)) return;
  // Staff the owner ticked for BM Player › Installer codes.
  const { data } = await (sb as any).rpc("player_section_allowed", { _section: "installer-codes" });
  if (data !== true) throw new Error("You don't have access to installer codes.");
}