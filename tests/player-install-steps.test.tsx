import { afterAll, describe, expect, it, mock } from "bun:test";
import { Window } from "happy-dom";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const win = new Window({ url: "http://localhost:8080/install-guides" });
const globals = globalThis as Record<string, unknown>;
const globalNames = ["window", "document", "navigator", "HTMLElement", "Node", "Event", "MouseEvent", "MutationObserver", "IS_REACT_ACT_ENVIRONMENT"];
const saved = Object.fromEntries(globalNames.map((name) => [name, globals[name]]));
Object.assign(globals, {
  window: win, document: win.document, navigator: win.navigator, HTMLElement: win.HTMLElement, Node: win.Node,
  Event: win.Event, MouseEvent: win.MouseEvent, MutationObserver: win.MutationObserver, IS_REACT_ACT_ENVIRONMENT: true,
});
afterAll(() => { Object.assign(globals, saved); });

const device = { downloaded: false, opened: false, pinAccepted: false };
const pinRequests: unknown[] = [];
mock.module("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
mock.module("@tanstack/react-router", () => ({ Link: ({ children }: { children: React.ReactNode }) => React.createElement("a", null, children) }));
mock.module("@/lib/app-transfer.functions", () => ({
  listMyAppTransfers: async () => [{ id: "t1", status: device.downloaded ? "completed" : "pending", downloads: device.downloaded ? 1 : 0, bytes: 0, totalBytes: 0 }],
}));
mock.module("@/lib/player-install.functions", () => ({
  createPlayerInstallLink: async () => ({ transferId: "t1", token: "4839201", expiresAt: "", version: "7.00" }),
  checkPlayerInstallOpened: async () => ({ opened: device.opened }),
}));
mock.module("@/lib/desktop-player-install.functions", () => ({
  createDesktopInstallPin: async (input: unknown) => { pinRequests.push(input); return { id: "p1", pin: "654321", expiresAt: "" }; },
  getDesktopInstallStatus: async () => ({ downloaded: false, pinAccepted: device.pinAccepted }),
}));
mock.module("@/hooks/use-file-manager-route", () => ({ useFileManagerRoute: () => ({ enabled: false, fileManagerUrl: "", fileCommanderUrl: "" }) }));
mock.module("@/components/app/AccountProfiles", () => ({ useAccountProfiles: () => ({ userId: null, activeProfile: null, loaded: true }) }));
mock.module("@/integrations/supabase/client", () => ({ supabase: {} }));
mock.module("@/components/app/InstallUnknownAppsHelp", () => ({ InstallUnknownAppsHelp: () => React.createElement("p", null, "allow unknown apps") }));

describe("Android/Amazon BM Player guide", () => {
  it("downloads and installs first, asks for the website PIN last, and finishes when BM Player accepts it", async () => {
    const { PlayerInstallSteps } = await import("../src/components/app/PlayerInstallSteps");
    const container = win.document.createElement("div") as unknown as HTMLElement;
    win.document.body.appendChild(container as never);
    const root = createRoot(container);
    const query = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await act(async () => root.render(React.createElement(QueryClientProvider, { client: query }, React.createElement(PlayerInstallSteps))));
    const button = (text: string) => Array.from(container.querySelectorAll("button")).find((b) => (b.textContent ?? "").includes(text));
    const click = async (text: string) => { const b = button(text); expect(b).toBeDefined(); await act(async () => { b!.dispatchEvent(new win.MouseEvent("click", { bubbles: true }) as never); await new Promise((r) => setTimeout(r, 20)); }); };
    const until = async (check: () => boolean) => { for (let i = 0; i < 70 && !check(); i++) await act(async () => { await new Promise((r) => setTimeout(r, 100)); }); expect(check()).toBe(true); };

    await click("Downloader app");
    expect(pinRequests).toEqual([{ data: { platform: "android" } }]);
    const labels = Array.from(container.querySelectorAll('ol[aria-label="Install parts"] li')).map((li) => li.textContent?.replace(/^\d+/, ""));
    expect(labels.slice(-3)).toEqual(["Download BM Player", "Install and open BM Player", "Enter your website PIN"]);
    for (const next of ["It's on my Device", "It's turned on", "I've checked this", "I pressed Allow"]) await click(next);
    // Download part: the address, no PIN, and Next locked until the Device starts downloading.
    expect(container.textContent).toContain("bmsupport.uk/4839201");
    expect(container.textContent).not.toContain("654321");
    expect(button("It's downloaded")!.hasAttribute("disabled")).toBe(true);

    device.opened = true;
    device.downloaded = true;
    // The finished download moves to installing; BM Player opening moves on to the PIN part by itself.
    await until(() => (container.textContent ?? "").includes("Part 7 of 7"));
    expect(container.textContent).toContain("654321");
    expect(container.textContent).toContain("Updating BM Player? You do not need a PIN.");
    expect(button("I'm updating — continue without a PIN")).toBeDefined();
    expect(button("PIN accepted")!.hasAttribute("disabled")).toBe(true);
    expect(container.querySelector('[aria-label="Installation confirmed"]')).toBeNull();

    device.pinAccepted = true;
    await until(() => container.querySelector('[aria-label="Installation confirmed"]') !== null);
    expect(container.textContent).toContain("accepted your website PIN");
    expect(button("Go to Link Device") ?? container.querySelector("a")).toBeTruthy();
    await act(async () => root.unmount());
    container.remove();
    query.clear();
  }, 30000);
});
