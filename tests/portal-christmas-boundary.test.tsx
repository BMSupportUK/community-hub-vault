import { afterAll, expect, setSystemTime, test } from "bun:test";
import { Window } from "happy-dom";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { usePortalChristmas } from "../src/hooks/use-portal-christmas";
import { PortalChristmasEffects } from "../src/components/app/PortalChristmasEffects";

const win = new Window({ url: "http://localhost:8080" });
const globals = globalThis as Record<string, unknown>;
const names = ["window", "document", "navigator", "HTMLElement", "Node", "IS_REACT_ACT_ENVIRONMENT"];
const saved = Object.fromEntries(names.map((name) => [name, globals[name]]));
Object.assign(globals, { window: win, document: win.document, navigator: win.navigator,
  HTMLElement: win.HTMLElement, Node: win.Node, IS_REACT_ACT_ENVIRONMENT: true });
afterAll(() => { setSystemTime(); Object.assign(globals, saved); });

function HomePicture() {
  const active = usePortalChristmas();
  return <><img src={active ? "winter.webp" : "original.jpg"} /><PortalChristmasEffects active={active} /></>;
}

test("an open Home changes at both December boundaries and removes every Christmas effect in January", async () => {
  const callbacks: (() => void)[] = [];
  const originalInterval = win.setInterval;
  const originalClear = win.clearInterval;
  win.setInterval = ((callback: () => void) => { callbacks.push(callback); return callbacks.length; }) as typeof win.setInterval;
  win.clearInterval = (() => {}) as typeof win.clearInterval;
  const container = win.document.createElement("div") as unknown as HTMLElement;
  const root = createRoot(container);
  try {
    setSystemTime(new Date("2026-11-30T23:59:59Z"));
    await act(async () => root.render(<HomePicture />));
    expect(container.querySelector("img")?.getAttribute("src")).toBe("original.jpg");
    expect(container.querySelector('[data-testid="portal-christmas"]')).toBeNull();
    setSystemTime(new Date("2026-12-01T00:00:00Z"));
    await act(async () => { callbacks.forEach((callback) => callback()); });
    expect(container.querySelector("img")?.getAttribute("src")).toBe("winter.webp");
    expect(container.querySelector('[data-testid="portal-christmas"]')).not.toBeNull();
    setSystemTime(new Date("2027-01-01T00:00:00Z"));
    await act(async () => { callbacks.forEach((callback) => callback()); });
    expect(container.querySelector("img")?.getAttribute("src")).toBe("original.jpg");
    expect(container.querySelector('[data-testid="portal-christmas"]')).toBeNull();
  } finally {
    await act(async () => root.unmount());
    win.setInterval = originalInterval;
    win.clearInterval = originalClear;
    setSystemTime();
  }
});