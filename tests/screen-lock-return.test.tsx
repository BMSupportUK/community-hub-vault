import { afterAll, describe, expect, it, mock } from "bun:test";
import { Window } from "happy-dom";
import React, { act } from "react";
import { createRoot } from "react-dom/client";

const win = new Window({ url: "http://localhost:8080/home" });
const globals = globalThis as Record<string, unknown>;
const globalNames = ["window", "document", "navigator", "HTMLElement", "Node", "Event", "CustomEvent", "KeyboardEvent", "MutationObserver", "IS_REACT_ACT_ENVIRONMENT"];
const saved = Object.fromEntries(globalNames.map(name => [name, globals[name]]));
Object.assign(globals, {
  window: win,
  document: win.document,
  navigator: win.navigator,
  HTMLElement: win.HTMLElement,
  Node: win.Node,
  Event: win.Event,
  CustomEvent: win.CustomEvent,
  KeyboardEvent: win.KeyboardEvent,
  MutationObserver: win.MutationObserver,
  IS_REACT_ACT_ENVIRONMENT: true,
});
afterAll(() => { Object.assign(globals, saved); });

type AccessResult = { open: boolean; enabled: boolean; timeout_minutes: number };
let access: () => Promise<AccessResult>;

mock.module("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: { id: "user-1" }, hasAny: () => false }),
}));
mock.module("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
mock.module("@/lib/screen-lock-admin.functions", () => ({
  getScreenLockAdminAccess: async () => ({ userId: "user-1", expiresAt: null }),
}));
mock.module("@/lib/application-access.functions", () => ({ screenAccess: (input: unknown) => (access as (i: unknown) => Promise<AccessResult>)(input) }));
let computerLocked: (() => void) | null = null;
let computerWatch = false;
mock.module("@/lib/computer-lock-watch", () => ({
  COMPUTER_LOCK_EVENT: "bm-computer-lock-access",
  COMPUTER_LOCK_ASKED_KEY: "screenlock:computer-lock-asked",
  computerLockSupported: () => computerWatch,
  computerLockAccess: async () => (computerWatch ? "granted" : "unsupported"),
  askComputerLockAccess: async () => false,
  watchComputerLock: (onLocked: () => void) => { computerLocked = onLocked; return () => { computerLocked = null; }; },
}));
let beat: (() => void) | null = null;
let beating = false;
mock.module("@/lib/sleep-heartbeat", () => ({
  startSleepHeartbeat: (onBeat: () => void) => { if (!beating) return null; beat = onBeat; return () => { beat = null; }; },
}));
mock.module("@/hooks/use-talk-channel-presence", () => ({
  resumeTalkPresence: () => undefined,
  suspendTalkPresence: async () => undefined,
}));
mock.module("@/components/app/ScreenLockOverlay", () => ({
  ScreenLockOverlay: () => React.createElement("div", null, "LOCK SCREEN"),
}));
const settingsQuery = {
  eq: () => ({ maybeSingle: async () => ({ data: { enabled: true, timeout_minutes: 10 }, error: null }) }),
};
const channel = {
  on: () => channel,
  subscribe: () => channel,
};
mock.module("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({ select: () => settingsQuery, insert: async () => ({ error: null }) }),
    channel: () => channel,
    removeChannel: async () => undefined,
  },
}));

type Mounted = { container: HTMLElement; content: () => HTMLElement | null; done: () => Promise<void> };
async function mountHome(): Promise<Mounted> {
  access = async () => ({ open: true, enabled: true, timeout_minutes: 10 });
  const { ScreenLockProvider } = await import("../src/components/app/ScreenLockProvider");
  const container = win.document.createElement("div") as unknown as HTMLElement;
  win.document.body.appendChild(container as never);
  const root = createRoot(container);
  await act(async () => root.render(React.createElement(ScreenLockProvider, null, React.createElement("div", null, "PRIVATE HOME"))));
  return {
    container,
    content: () => container.querySelector<HTMLElement>("[data-screen-lock-content]"),
    done: async () => { await act(async () => root.unmount()); container.remove(); },
  };
}
const pending = () => { access = () => new Promise<AccessResult>(() => undefined); };
const ELEVEN_MINUTES = 11 * 60_000;

describe("browser return is either open or locked", () => {
  it("stale-popup cleanup preserves the shared page frame's scroll lock", async () => {
    const home = await mountHome();
    try {
      await act(async () => {
        win.document.documentElement.style.overflow = "hidden";
        win.document.body.style.overflow = "hidden";
        win.document.body.style.pointerEvents = "none";
      });
      expect(win.document.body.style.pointerEvents).toBe("");
      expect(win.document.body.style.overflow).toBe("hidden");
    } finally {
      await home.done();
      win.document.documentElement.style.overflow = "";
      win.document.body.style.overflow = "";
    }
  });

  it("stale-popup cleanup still clears an abandoned popup scroll lock", async () => {
    const home = await mountHome();
    try {
      await act(async () => {
        win.document.body.style.overflow = "hidden";
        win.document.body.style.pointerEvents = "none";
      });
      expect(win.document.body.style.pointerEvents).toBe("");
      expect(win.document.body.style.overflow).toBe("");
    } finally { await home.done(); }
  });

  it("a return inside the idle time keeps the page open with nothing in between", async () => {
    const home = await mountHome();
    try {
      pending();
      for (const name of ["focus", "pageshow"]) {
        await act(async () => { win.dispatchEvent(new win.Event(name)); });
        expect(home.content()?.hidden).toBe(false);
        expect(home.content()?.hasAttribute("inert")).toBe(false);
        expect(home.container.textContent).toBe("PRIVATE HOME");
        expect(home.container.querySelector('[data-testid="screen-lock-return-cover"]')).toBeNull();
      }
    } finally { await home.done(); }
  });

  it("a return after the idle time shows the lock at once, before any server answer", async () => {
    const home = await mountHome();
    const realNow = Date.now;
    try {
      pending();
      Date.now = () => realNow() + ELEVEN_MINUTES;
      await act(async () => { win.dispatchEvent(new win.Event("focus")); });
      expect(home.container.textContent).toContain("LOCK SCREEN");
      expect(home.container.textContent).not.toContain("PRIVATE HOME");
      expect(home.content()?.hidden).toBe(true);
    } finally { Date.now = realNow; await home.done(); }
  });

  it("a restored page is hidden on leaving and reopened immediately inside the idle time", async () => {
    const home = await mountHome();
    try {
      pending();
      await act(async () => { win.dispatchEvent(new win.Event("pagehide")); });
      expect(home.content()?.hidden).toBe(true);
      expect(home.content()?.getAttribute("inert")).toBe("");
      await act(async () => { win.dispatchEvent(new win.Event("pageshow")); });
      expect(home.content()?.hidden).toBe(false);
      expect(home.content()?.hasAttribute("inert")).toBe(false);
      expect(home.container.textContent).toBe("PRIVATE HOME");
    } finally { await home.done(); }
  });

  it("a restored page past the idle time goes straight to the lock", async () => {
    const home = await mountHome();
    const realNow = Date.now;
    try {
      pending();
      await act(async () => { win.dispatchEvent(new win.Event("pagehide")); });
      Date.now = () => realNow() + ELEVEN_MINUTES;
      await act(async () => { win.dispatchEvent(new win.Event("pageshow")); });
      expect(home.container.textContent).toContain("LOCK SCREEN");
      expect(home.content()?.hidden).toBe(true);
    } finally { Date.now = realNow; await home.done(); }
  });

  const setVisibility = (state: "hidden" | "visible") => {
    Object.defineProperty(win.document, "visibilityState", { configurable: true, get: () => state });
    win.document.dispatchEvent(new win.Event("visibilitychange") as never);
  };

  it("leaving the app hides the private page and a quick return reopens it in the same step", async () => {
    const home = await mountHome();
    try {
      pending();
      await act(async () => { setVisibility("hidden"); });
      expect(home.content()?.style.visibility).toBe("hidden");
      await act(async () => { setVisibility("visible"); });
      expect(home.content()?.style.visibility).toBe("");
      expect(home.content()?.hasAttribute("data-screen-lock-away")).toBe(false);
      expect(home.content()?.hidden).toBe(false);
      expect(home.container.textContent).toBe("PRIVATE HOME");
    } finally { setVisibility("visible"); await home.done(); }
  });

  it("an app left past the idle time stays hidden until the lock replaces it", async () => {
    const home = await mountHome();
    const realNow = Date.now;
    try {
      pending();
      await act(async () => { setVisibility("hidden"); });
      Date.now = () => realNow() + ELEVEN_MINUTES;
      // Still away: the page the phone or browser kept is the hidden one.
      expect(home.content()?.style.visibility).toBe("hidden");
      await act(async () => { setVisibility("visible"); });
      expect(home.container.textContent).toContain("LOCK SCREEN");
      expect(home.container.textContent).not.toContain("PRIVATE HOME");
      expect(home.content()?.hidden).toBe(true);
    } finally { Date.now = realNow; setVisibility("visible"); await home.done(); }
  });

  it("a computer waking from sleep locks at once, even inside the idle time", async () => {
    const home = await mountHome();
    const realNow = Date.now;
    try {
      pending();
      Date.now = () => realNow() + 30_000;
      await act(async () => { win.dispatchEvent(new win.Event("focus")); });
      expect(home.container.textContent).toContain("LOCK SCREEN");
      expect(home.container.textContent).not.toContain("PRIVATE HOME");
      expect(home.content()?.hidden).toBe(true);
    } finally { Date.now = realNow; await home.done(); }
  });

  it("a minute in another window is not mistaken for sleep", async () => {
    const home = await mountHome();
    const realNow = Date.now;
    try {
      pending();
      await act(async () => { setVisibility("hidden"); });
      Date.now = () => realNow() + 60_000;
      await act(async () => { setVisibility("visible"); });
      expect(home.content()?.hidden).toBe(false);
      expect(home.container.textContent).toBe("PRIVATE HOME");
    } finally { Date.now = realNow; setVisibility("visible"); await home.done(); }
  });

  it("locking the computer locks the app at once, with the browser still running", async () => {
    computerWatch = true;
    const home = await mountHome();
    try {
      pending();
      expect(home.container.textContent).toBe("PRIVATE HOME");
      await act(async () => { computerLocked?.(); });
      expect(home.container.textContent).toContain("LOCK SCREEN");
      expect(home.container.textContent).not.toContain("PRIVATE HOME");
      expect(home.content()?.hidden).toBe(true);
    } finally { computerWatch = false; await home.done(); }
  });

  it("a short sleep that starts with the page already hidden locks before it is seen again", async () => {
    beating = true;
    const home = await mountHome();
    const realNow = Date.now;
    let ahead = 0;
    try {
      pending();
      Date.now = () => realNow() + ahead;
      await act(async () => { beat?.(); });
      // The computer hides the page, keeps ticking for a minute in another window: still open.
      await act(async () => { setVisibility("hidden"); });
      for (let second = 0; second < 60; second += 1) { ahead += 1_000; await act(async () => { beat?.(); }); }
      expect(home.container.textContent).not.toContain("LOCK SCREEN");
      // Then it sleeps for thirty seconds: the first beat after waking locks, still hidden.
      ahead += 30_000;
      await act(async () => { beat?.(); });
      expect(home.container.textContent).toContain("LOCK SCREEN");
      await act(async () => { setVisibility("visible"); });
      expect(home.container.textContent).toContain("LOCK SCREEN");
      expect(home.container.textContent).not.toContain("PRIVATE HOME");
      expect(home.content()?.hidden).toBe(true);
    } finally { beating = false; Date.now = realNow; setVisibility("visible"); await home.done(); }
  });

  it("waking with the return event first still locks before the page is shown", async () => {
    beating = true;
    const home = await mountHome();
    const realNow = Date.now;
    try {
      pending();
      await act(async () => { beat?.(); });
      await act(async () => { setVisibility("hidden"); });
      Date.now = () => realNow() + 30_000;
      await act(async () => { setVisibility("visible"); });
      expect(home.container.textContent).toContain("LOCK SCREEN");
      expect(home.content()?.hidden).toBe(true);
    } finally { beating = false; Date.now = realNow; setVisibility("visible"); await home.done(); }
  });

  it("a sleep lock made while offline is not undone by a later check", async () => {
    const home = await mountHome();
    const realNow = Date.now;
    try {
      access = async () => { throw new Error("offline"); };
      Date.now = () => realNow() + 30_000;
      await act(async () => { win.dispatchEvent(new win.Event("focus")); await Promise.resolve(); });
      Date.now = realNow;
      // Back online: the server never heard about the lock and still says open.
      const calls: boolean[] = [];
      access = (async (input?: { data?: { lock?: boolean } }) => { calls.push(Boolean(input?.data?.lock)); return { open: !calls.includes(true) ? true : false, enabled: true, timeout_minutes: 10 }; }) as never;
      await act(async () => { win.dispatchEvent(new win.Event("focus")); await new Promise(r => setTimeout(r, 20)); });
      expect(calls[0]).toBe(true);
      expect(home.container.textContent).toContain("LOCK SCREEN");
      expect(home.content()?.hidden).toBe(true);
    } finally { Date.now = realNow; await home.done(); }
  });

  it("a failed background check leaves the open page open", async () => {
    const home = await mountHome();
    try {
      access = async () => { throw new Error("offline"); };
      await act(async () => { win.dispatchEvent(new win.Event("focus")); });
      expect(home.content()?.hidden).toBe(false);
      expect(home.container.textContent).toBe("PRIVATE HOME");
    } finally { await home.done(); }
  });

  it("a server answer that the screen is locked still locks the page", async () => {
    const home = await mountHome();
    try {
      access = async () => ({ open: false, enabled: true, timeout_minutes: 10 });
      await act(async () => { win.dispatchEvent(new win.Event("focus")); await Promise.resolve(); });
      expect(home.container.textContent).toContain("LOCK SCREEN");
      expect(home.content()?.hidden).toBe(true);
    } finally { await home.done(); }
  });
});
