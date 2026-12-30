export const SPORTS_GUIDE_PDF_PATH = "sports-guides/bm-support-sports-finder-2026-12-30.pdf";

/** Match the Sports Guide page's role gate, with owner access always retained. */
export function canReadSportsGuidePdf(roles: readonly string[], allowedRoles: readonly string[] | null) {
  if (roles.includes("admin")) return true;
  return allowedRoles === null || roles.some((role) => allowedRoles.includes(role));
}