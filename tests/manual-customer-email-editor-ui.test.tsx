import { afterAll, expect, mock, test } from "bun:test";
import { Window } from "happy-dom";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const win = new Window({ url: "http://localhost:8080/admin" });
const globals = globalThis as Record<string, unknown>;
const names = ["window", "document", "navigator", "HTMLElement", "Node", "Event", "IS_REACT_ACT_ENVIRONMENT"];
const saved = Object.fromEntries(names.map((name) => [name, globals[name]]));
Object.assign(globals, { window: win, document: win.document, navigator: win.navigator, HTMLElement: win.HTMLElement, Node: win.Node, Event: win.Event, IS_REACT_ACT_ENVIRONMENT: true });
afterAll(() => Object.assign(globals, saved));
const calls: { name: string; args: unknown }[] = [];
let storedEmail = "";
mock.module("@/integrations/supabase/client", () => ({ supabase: { rpc: async (name: string, args: { p_email?: string }) => {
  calls.push({ name, args });
  if (name === "admin_set_manual_customer_email") storedEmail = args.p_email ?? "";
  return { data: name === "admin_manual_customer_email" ? storedEmail : null, error: null };
} } }));
mock.module("@/components/ui/input", () => ({ Input: ({ onChange, ...props }: any) => <input {...props} onInput={onChange} /> }));
mock.module("sonner", () => ({ toast: { success: () => {} } }));

test("manual customer edit shows an email field, rejects extra words and saves the full valid address", async () => {
  const { ManualCustomerEmailEditor } = await import("../src/components/app/ManualCustomerEmailEditor");
  const container = win.document.createElement("div") as unknown as HTMLElement;
  win.document.body.appendChild(container as never);
  const root = createRoot(container);
  const query = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => { root.render(<QueryClientProvider client={query}><ManualCustomerEmailEditor customerId="manual-customer" /></QueryClientProvider>); });
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)); });
  const input = container.querySelector<HTMLInputElement>('input[aria-label="Customer email"]')!;
  expect(input).not.toBeNull();
  const button = container.querySelector("button")!;
  expect(button.disabled).toBe(true);
  async function fill(value: string) {
    await act(async () => {
      Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, "value")!.set!.call(input, value);
      input.dispatchEvent(new win.Event("input", { bubbles: true }) as never);
    });
  }
  await fill("customer@example.com extra");
  expect(button.disabled).toBe(true);
  expect(container.querySelector('[role="alert"]')?.textContent).toContain("no extra words");
  await fill("Customer@Example.com");
  expect(button.disabled).toBe(false);
  await act(async () => { button.click(); await new Promise((resolve) => setTimeout(resolve, 20)); });
  expect(calls.find((call) => call.name === "admin_set_manual_customer_email")?.args).toEqual({ p_customer_id: "manual-customer", p_email: "customer@example.com" });
  expect(input.value).toBe("customer@example.com");
  await act(async () => root.unmount());
  query.clear(); container.remove();
});