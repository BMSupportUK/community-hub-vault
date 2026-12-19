import { afterAll, expect, mock, test } from "bun:test";
import { Window } from "happy-dom";
import React, { act } from "react";
import { createRoot } from "react-dom/client";

const win = new Window({ url: "http://localhost:8080/admin-player" });
const globals = globalThis as Record<string, unknown>;
const names = ["window", "document", "navigator", "HTMLElement", "Node", "Event", "IS_REACT_ACT_ENVIRONMENT"];
const saved = Object.fromEntries(names.map(name => [name, globals[name]]));
Object.assign(globals, { window: win, document: win.document, navigator: win.navigator, HTMLElement: win.HTMLElement, Node: win.Node, Event: win.Event, IS_REACT_ACT_ENVIRONMENT: true });
afterAll(() => Object.assign(globals, saved));
let refresh: () => Promise<{ until: string | null }>;
let revoke: (input: { data: { gate: string } }) => Promise<{ revoked: boolean }>;
mock.module("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
mock.module("@tanstack/react-router", () => ({ Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a> }));
mock.module("@/lib/staff-pin.functions", () => ({
  refreshPlayerAdminGate: () => refresh(),
  unlockPlayerAdminWithPin: async () => ({ ok: true, until: new Date(Date.now() + 600000).toISOString() }),
}));
mock.module("@/lib/security-gates.functions", () => ({ revokeSensitiveGate: (input: { data: { gate: string } }) => revoke(input) }));
const future = () => ({ until: new Date(Date.now() + 600000).toISOString() });
async function mount() {
  const { PlayerAdminGate } = await import("../src/components/app/PlayerAdminGate");
  const container = win.document.createElement("div") as unknown as HTMLElement;
  win.document.body.appendChild(container as never);
  const root = createRoot(container);
  await act(async () => root.render(<PlayerAdminGate><div>PRIVATE PLAYER PANEL</div></PlayerAdminGate>));
  return { container, async done() { await act(async () => root.unmount()); container.remove(); } };
}
function button(container: HTMLElement, label: string) {
  const found = Array.from(container.querySelectorAll("button")).find(b => b.textContent === label);
  if (!found) throw new Error(`Missing ${label}`);
  return found;
}
test("Lock panel hides content immediately, revokes only player access and ignores an old refresh", async () => {
  let finishRefresh: ((value: { until: string }) => void) | undefined;
  let finishRevoke: ((value: { revoked: boolean }) => void) | undefined;
  refresh = async () => future();
  const calls: string[] = [];
  revoke = input => { calls.push(input.data.gate); return new Promise(resolve => { finishRevoke = resolve; }); };
  const view = await mount();
  try {
    expect(view.container.textContent).toContain("PRIVATE PLAYER PANEL");
    refresh = () => new Promise(resolve => { finishRefresh = resolve; });
    await act(async () => { win.dispatchEvent(new win.Event("mousemove")); });
    await act(async () => { button(view.container, "Lock panel").click(); });
    expect(view.container.textContent).not.toContain("PRIVATE PLAYER PANEL");
    expect(view.container.textContent).toContain("BM Player Admin login");
    expect(button(view.container, "Log in").disabled).toBe(true);
    expect(calls).toEqual(["player"]);
    expect(finishRefresh).toBeDefined();
    await act(async () => { finishRefresh!(future() as { until: string }); finishRevoke!({ revoked: true }); });
    expect(view.container.textContent).not.toContain("PRIVATE PLAYER PANEL");
    refresh = async () => ({ until: null });
    await act(async () => { view.container.querySelector("form")!.dispatchEvent(new win.Event("submit", { bubbles: true, cancelable: true }) as unknown as Event); });
    expect(view.container.textContent).toContain("PRIVATE PLAYER PANEL");
  } finally { await view.done(); }
});
test("failed revocation keeps the panel hidden and requires a successful retry", async () => {
  refresh = async () => future();
  revoke = async () => { throw new Error("Offline"); };
  const view = await mount();
  try {
    await act(async () => { button(view.container, "Lock panel").click(); });
    expect(view.container.textContent).not.toContain("PRIVATE PLAYER PANEL");
    expect(button(view.container, "Log in").disabled).toBe(true);
    revoke = async () => ({ revoked: true });
    await act(async () => { button(view.container, "Retry locking").click(); });
    expect(view.container.textContent).not.toContain("Retry locking");
    expect(view.container.textContent).toContain("BM Player Admin login");
  } finally { await view.done(); }
});
