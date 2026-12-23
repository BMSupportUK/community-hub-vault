import { afterAll, expect, mock, test } from "bun:test";
import { Window } from "happy-dom";
import React, { act } from "react";
import { createRoot } from "react-dom/client";

const win = new Window({ url: "http://localhost:8080" });
const globals = globalThis as Record<string, unknown>;
const names = ["window", "document", "navigator", "HTMLElement", "Node", "IS_REACT_ACT_ENVIRONMENT"];
const saved = Object.fromEntries(names.map(name => [name, globals[name]]));
Object.assign(globals, { window: win, document: win.document, navigator: win.navigator, HTMLElement: win.HTMLElement, Node: win.Node, IS_REACT_ACT_ENVIRONMENT: true });
afterAll(() => { Object.assign(globals, saved); });

mock.module("@/lib/checkout.functions", () => ({ listCheckoutChat: () => undefined, sendCheckoutChat: () => undefined }));
mock.module("@/hooks/use-auth", () => ({ useAuth: () => ({ user: null }) }));
mock.module("@/integrations/supabase/client", () => ({ supabase: {} }));
mock.module("@/components/app/mentions", () => ({ MentionText: ({ content }: { content: string }) => React.createElement("span", null, content), useMentionAutocomplete: () => ({}) }));
const { Thread } = await import("../src/components/checkout/CheckoutChat");

test("order chat scrolls only its messages, never the surrounding page", async () => {
  const page = win.document.createElement("main");
  win.document.body.appendChild(page);
  page.scrollTop = 125;
  let ancestorScrolls = 0;
  const original = win.HTMLElement.prototype.scrollIntoView;
  win.HTMLElement.prototype.scrollIntoView = () => { ancestorScrolls++; page.scrollTop = 900; };
  const root = createRoot(page as unknown as HTMLElement);
  try {
    await act(async () => root.render(<Thread messages={[]} mine="staff" />));
    const pane = page.firstElementChild as unknown as HTMLElement;
    Object.defineProperty(pane, "scrollHeight", { value: 700 });
    await act(async () => root.render(<Thread messages={[{ id: "reply-1", sender: "customer", content: "A new reply", created_at: "2026-12-23T08:00:00Z" }]} mine="staff" />));
    expect(pane.scrollTop).toBe(700);
    expect(page.scrollTop).toBe(125);
    expect(ancestorScrolls).toBe(0);
  } finally {
    await act(async () => root.unmount());
    page.remove();
    win.HTMLElement.prototype.scrollIntoView = original;
  }
});