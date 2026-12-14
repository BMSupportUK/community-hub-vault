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
mock.module("@/lib/application-access.functions", () => ({ screenAccess: () => access() }));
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

describe("protected content on browser return", () => {
  it("is hidden synchronously and stays hidden until the delayed lock answer", async () => {
    access = async () => ({ open: true, enabled: true, timeout_minutes: 10 });
    const { ScreenLockProvider } = await import("../src/components/app/ScreenLockProvider");
    const container = win.document.createElement("div");
    win.document.body.appendChild(container);
    const root = createRoot(container);
    try {
      await act(async () => root.render(React.createElement(ScreenLockProvider, null, React.createElement("div", null, "PRIVATE HOME"))));
      const content = container.querySelector<HTMLElement>("[data-screen-lock-content]");
      expect(content?.hidden).toBe(false);
      expect(container.textContent).toContain("PRIVATE HOME");

      let resolveAccess!: (value: AccessResult) => void;
      access = () => new Promise(resolve => { resolveAccess = resolve; });
      let hiddenDuringPageHide: boolean | undefined;
      const observeHidden = () => { hiddenDuringPageHide = content?.hidden; };
      win.addEventListener("pagehide", observeHidden, { once: true });
      await act(async () => { win.dispatchEvent(new win.Event("pagehide")); });
      expect(hiddenDuringPageHide).toBe(true);
      expect(content?.getAttribute("inert")).toBe("");

      await act(async () => {
        win.dispatchEvent(new win.Event("pageshow"));
        await Promise.resolve();
      });
      expect(container.querySelector('[data-testid="screen-lock-return-cover"]')).not.toBeNull();
      expect(container.textContent).not.toContain("Checking screen lock");
      expect(container.textContent).not.toContain("LOCK SCREEN");
      expect(content?.hidden).toBe(true);

      await act(async () => {
        resolveAccess({ open: false, enabled: true, timeout_minutes: 10 });
        await Promise.resolve();
      });
      expect(container.textContent).toContain("LOCK SCREEN");
      expect(container.querySelector('[data-testid="screen-lock-return-cover"]')).toBeNull();
      expect(container.textContent).not.toContain("Checking screen lock");
      expect(content?.hidden).toBe(true);
    } finally {
      await act(async () => root.unmount());
      container.remove();
    }
  });

  it("reveals the existing page only after a successful unlocked return answer", async () => {
    access = async () => ({ open: true, enabled: true, timeout_minutes: 10 });
    const { ScreenLockProvider } = await import("../src/components/app/ScreenLockProvider");
    const container = win.document.createElement("div");
    win.document.body.appendChild(container);
    const root = createRoot(container);
    try {
      await act(async () => root.render(React.createElement(ScreenLockProvider, null, React.createElement("div", null, "PRIVATE HOME"))));
      const content = container.querySelector<HTMLElement>("[data-screen-lock-content]");
      expect(content?.hidden).toBe(false);

      let resolveAccess!: (value: AccessResult) => void;
      access = () => new Promise(resolve => { resolveAccess = resolve; });
      await act(async () => {
        win.dispatchEvent(new win.Event("pagehide"));
        win.dispatchEvent(new win.Event("pageshow"));
        await Promise.resolve();
      });
      expect(content?.hidden).toBe(true);
      expect(container.querySelector('[data-testid="screen-lock-return-cover"]')).not.toBeNull();
      expect(container.textContent).not.toContain("Checking screen lock");

      await act(async () => {
        resolveAccess({ open: true, enabled: true, timeout_minutes: 10 });
        await Promise.resolve();
      });
      expect(content?.hidden).toBe(false);
      expect(content?.hasAttribute("inert")).toBe(false);
      expect(container.querySelector('[data-testid="screen-lock-return-cover"]')).toBeNull();
      expect(container.textContent).not.toContain("Checking screen lock");
    } finally {
      await act(async () => root.unmount());
      container.remove();
    }
  });

  it("an old in-flight open answer cannot flash Home after a newer return", async () => {
    access = async () => ({ open: true, enabled: true, timeout_minutes: 10 });
    const { ScreenLockProvider } = await import("../src/components/app/ScreenLockProvider");
    const container = win.document.createElement("div");
    win.document.body.appendChild(container);
    const root = createRoot(container);
    try {
      await act(async () => root.render(React.createElement(ScreenLockProvider, null, React.createElement("div", null, "PRIVATE HOME"))));
      const answers: ((value: AccessResult) => void)[] = [];
      access = () => new Promise(resolve => { answers.push(resolve); });
      await act(async () => { win.dispatchEvent(new win.Event("focus")); });
      await act(async () => {
        win.dispatchEvent(new win.Event("pagehide"));
        win.dispatchEvent(new win.Event("pageshow"));
      });
      await act(async () => { answers[0]!({ open: true, enabled: true, timeout_minutes: 10 }); });
      expect(container.querySelector<HTMLElement>("[data-screen-lock-content]")?.hidden).toBe(true);
      expect(container.querySelector('[data-testid="screen-lock-return-cover"]')).not.toBeNull();
      expect(answers.length).toBe(2);
      await act(async () => { answers[1]!({ open: false, enabled: true, timeout_minutes: 10 }); });
      expect(container.textContent).toContain("LOCK SCREEN");
      expect(container.querySelector<HTMLElement>("[data-screen-lock-content]")?.hidden).toBe(true);
    } finally {
      await act(async () => root.unmount());
      container.remove();
    }
  });

  it("failed return checks keep private content covered without a loading picture", async () => {
    access = async () => ({ open: true, enabled: true, timeout_minutes: 10 });
    const { ScreenLockProvider } = await import("../src/components/app/ScreenLockProvider");
    const container = win.document.createElement("div");
    win.document.body.appendChild(container);
    const root = createRoot(container);
    try {
      await act(async () => root.render(React.createElement(ScreenLockProvider, null, React.createElement("div", null, "PRIVATE HOME"))));
      access = async () => { throw new Error("offline"); };
      await act(async () => { win.dispatchEvent(new win.Event("focus")); });
      expect(container.querySelector<HTMLElement>("[data-screen-lock-content]")?.hidden).toBe(true);
      expect(container.querySelector('[data-testid="screen-lock-return-cover"]')).not.toBeNull();
      expect(container.textContent).not.toContain("Checking screen lock");
    } finally {
      await act(async () => root.unmount());
      container.remove();
    }
  });
});
