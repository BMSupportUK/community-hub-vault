/** Missing or cleared PINs need setup; never return the stored hash to the browser. */
export function portalPinNeedsSetup(access: { pin_hash: string | null } | null): boolean {
  return !access?.pin_hash;
}