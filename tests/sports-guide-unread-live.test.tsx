import { afterAll, expect, mock, test } from "bun:test";
import { Window } from "happy-dom";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const win = new Window({ url: "http://localhost:8080/sports-guides" });
const globals = globalThis as Record<string, unknown>;
const names = ["window", "document", "navigator", "HTMLElement", "Node", "Event", "IS_REACT_ACT_ENVIRONMENT"];
const saved = Object.fromEntries(names.map((name) => [name, globals[name]]));
Object.assign(globals, { window: win, document: win.document, navigator: win.navigator, HTMLElement: win.HTMLElement, Node: win.Node, Event: win.Event, IS_REACT_ACT_ENVIRONMENT: true });
afterAll(() => { mock.restore(); Object.assign(globals, saved); win.happyDOM.abort(); });
let storedCount = 3;
const channels: { topic: string; broadcast?: () => void; status?: (status: string) => void }[] = [];
mock.module("@/integrations/supabase/client", () => ({ supabase: {
  rpc: async () => ({ data: storedCount, error: null }),
  channel: (topic: string) => {
    const record: typeof channels[number] = { topic };
    channels.push(record);
    const channel = {
      on: (_type: string, _filter: unknown, callback: () => void) => { record.broadcast = callback; return channel; },
      subscribe: (callback: (status: string) => void) => { record.status = callback; return channel; },
    };
    return channel;
  },
  removeChannel: async () => "ok",
} }));

test("desktop and drawer share private live signals and both update after reading without navigation", async () => {
  const { useSportsGuideUnread, SPORTS_GUIDE_READ_CHANGED } = await import("../src/hooks/use-sports-guide-unread");
  function Badge() { return <span>{useSportsGuideUnread("test-user")}</span>; }
  const container = win.document.createElement("div") as unknown as HTMLElement;
  win.document.body.appendChild(container as never);
  const root = createRoot(container);
  const query = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const flush = async () => { await act(async () => { await new Promise((resolve) => setTimeout(resolve, 150)); }); };
  try {
    await act(async () => { root.render(<QueryClientProvider client={query}><Badge /><Badge /></QueryClientProvider>); });
    await flush();
    expect(container.textContent).toBe("33");
    expect(channels.map((c) => c.topic)).toEqual(["sports-guide-badge", "sports-guide-reads:test-user"]);
    storedCount = 2;
    await act(async () => { win.dispatchEvent(new win.Event(SPORTS_GUIDE_READ_CHANGED)); });
    await flush(); expect(container.textContent).toBe("22");
    storedCount = 0;
    channels.find((c) => c.topic === "sports-guide-reads:test-user")?.broadcast?.();
    await flush(); expect(container.textContent).toBe("00");
    storedCount = 4;
    channels.find((c) => c.topic === "sports-guide-badge")?.broadcast?.();
    await flush(); expect(container.textContent).toBe("44");
    channels[0]?.status?.("SUBSCRIBED");
    storedCount = 1;
    channels[0]?.status?.("SUBSCRIBED");
    await flush(); expect(container.textContent).toBe("11");
  } finally {
    await act(async () => root.unmount());
    query.clear(); container.remove();
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
});