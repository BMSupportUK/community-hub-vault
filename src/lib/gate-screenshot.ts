const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const MARKER = new RegExp(`\\n?\\[Screenshot\\]\\(bm-gate:(${UUID}/${UUID}/${UUID}\\.(?:png|jpg|webp))\\)$`, "i");

export function gateScreenshotMessage(text: string, path: string) {
  return `${text.trim()}\n[Screenshot](bm-gate:${path})`.trim();
}

export function parseGateScreenshot(content: string) {
  const match = MARKER.exec(content);
  return { text: match ? content.slice(0, match.index).trim() : content, path: match?.[1] ?? null };
}

export function screenshotExtension(type: string) {
  return type === "image/png" ? "png" : type === "image/jpeg" ? "jpg" : type === "image/webp" ? "webp" : null;
}