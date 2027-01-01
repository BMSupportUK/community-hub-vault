import { afterAll, expect, mock, test } from "bun:test";
import { Window } from "happy-dom";
import { act } from "react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { createRoot } from "react-dom/client";

const win = new Window({ url: "http://localhost:8080" });
const globals = globalThis as Record<string, unknown>;
const names = ["window", "document", "navigator", "HTMLElement", "Node", "Event", "IS_REACT_ACT_ENVIRONMENT"];
const saved = Object.fromEntries(names.map((n) => [n, globals[n]]));
Object.assign(globals, { window: win, document: win.document, navigator: win.navigator, HTMLElement: win.HTMLElement, Node: win.Node, Event: win.Event, IS_REACT_ACT_ENVIRONMENT: true });
afterAll(() => Object.assign(globals, saved));

mock.module("@/components/ui/alert-dialog", () => ({
  AlertDialog: ({ open, children }: { open: boolean; children: ReactNode }) => open ? <>{children}</> : null,
  AlertDialogContent: ({ children }: { children: ReactNode }) => <section>{children}</section>,
  AlertDialogHeader: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  AlertDialogTitle: ({ children }: { children: ReactNode }) => <h2>{children}</h2>,
  AlertDialogDescription: ({ children }: { children: ReactNode }) => <p>{children}</p>,
  AlertDialogFooter: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  AlertDialogCancel: ({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) => <button {...props}>{children}</button>,
  AlertDialogAction: ({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) => <button {...props}>{children}</button>,
}));

const fixture = {
  title: "Arsenal v Manchester United",
  date: "Sunday 20 December 2026",
  time: "16:30",
  path: "11111111-1111-1111-1111-111111111111/0.png",
  url: "https://example.test/fixture.png",
};

test("the confirmation dialog names the fixture and waits for the explicit confirm", async () => {
  const { PostponeFixtureDialog } = await import("../src/components/app/PostponeFixtureDialog");
  const container = win.document.createElement("div") as unknown as HTMLElement;
  win.document.body.appendChild(container as never);
  const root = createRoot(container);
  let confirmed = 0;
  try {
    await act(async () => root.render(<PostponeFixtureDialog fixture={fixture} open pending={false} onOpenChange={() => {}} onConfirm={() => { confirmed++; }} />));
    expect(container.textContent).toContain("Postpone this fixture?");
    expect(container.textContent).toContain(fixture.title);
    expect(container.textContent).toContain("red POSTPONED banner");
    expect(confirmed).toBe(0);
    const button = Array.from(container.querySelectorAll("button")).find((candidate) => candidate.textContent?.includes("Yes, postpone fixture"));
    expect(button).toBeTruthy();
    await act(async () => button!.click());
    expect(confirmed).toBe(1);
  } finally { await act(async () => root.unmount()); container.remove(); }
});
