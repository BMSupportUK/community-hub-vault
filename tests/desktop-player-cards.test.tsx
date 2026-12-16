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
  window: win,
  document: win.document,
  navigator: win.navigator,
  HTMLElement: win.HTMLElement,
  Node: win.Node,
  Event: win.Event,
  MouseEvent: win.MouseEvent,
  MutationObserver: win.MutationObserver,
  IS_REACT_ACT_ENVIRONMENT: true,
});
afterAll(() => { Object.assign(globals, saved); });

mock.module("@/hooks/use-auth", () => ({ useAuth: () => ({ user: null }) }));
mock.module("@/components/app/DesktopPlayerInstallSteps", () => ({
  DesktopPlayerInstallSteps: ({ platform }: { platform: string }) => React.createElement("div", null, `${platform} guided steps`),
}));

async function checkCard(platform: "windows" | "mac") {
  const { WindowsPlayerDownload } = await import("../src/components/app/WindowsPlayerDownload");
  const { MacPlayerDownload } = await import("../src/components/app/MacPlayerDownload");
  const query = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  query.setQueryData([`${platform}-player-release`], { version: platform === "windows" ? "0.4.168" : "0.1.155", bytes: 1000 });
  const container = win.document.createElement("div") as unknown as HTMLElement;
  win.document.body.appendChild(container as never);
  const root = createRoot(container);
  const Card = platform === "windows" ? WindowsPlayerDownload : MacPlayerDownload;
  await act(async () => root.render(React.createElement(QueryClientProvider, { client: query }, React.createElement(Card))));
  const install = Array.from(container.querySelectorAll("button")).find((button) => button.textContent === "Install BM Player");
  expect(install).toBeDefined();
  expect(container.querySelector(`a[href="/api/public/player-${platform}"]`)).toBeNull();
  expect(container.textContent).not.toContain(`${platform} guided steps`);
  await act(async () => install!.dispatchEvent(new win.MouseEvent("click", { bubbles: true })));
  expect(container.textContent).toContain(`${platform} guided steps`);
  expect(container.querySelector(`a[href="/api/public/player-${platform}"]`)).toBeNull();
  await act(async () => root.unmount());
  container.remove();
  query.clear();
}

describe("desktop BM Player install cards", () => {
  it("Windows reveals the steps without starting a download", () => checkCard("windows"));
  it("Mac reveals the steps without starting a download", () => checkCard("mac"));
});
