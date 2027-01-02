import { afterAll, expect, test } from "bun:test";
import { Window } from "happy-dom";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { PremierLeagueFixtureRow, repeatedPictureRows, sortFixtureRowsByStart, searchedFixtureRow } from "../src/components/app/PremierLeagueFixtureRow";
import { ukListingInstant } from "../src/lib/import-time";
const win = new Window({ url: "http://localhost:8080" });
const globals = globalThis as Record<string, unknown>;
const names = ["window", "document", "navigator", "HTMLElement", "Node", "Event", "IS_REACT_ACT_ENVIRONMENT"];
const saved = Object.fromEntries(names.map((n) => [n, globals[n]]));
Object.assign(globals, { window: win, document: win.document, navigator: win.navigator, HTMLElement: win.HTMLElement, Node: win.Node, Event: win.Event, IS_REACT_ACT_ENVIRONMENT: true });
afterAll(() => Object.assign(globals, saved));
const picture = { title: "Arsenal vs Manchester United", date: "Sunday 20 December 2026", time: "16:30", path: "11111111-1111-1111-1111-111111111111/0.png", url: "https://example.test/fixture.png" };
const html = `<div data-tz-row="1" data-tz-utc="${ukListingInstant(picture.date, picture.time)}"><div>Sun 20 Dec · 16:30 UK <span data-tz-day-notice="1">Different local day</span></div><div data-tz-name="1">Arsenal v Manchester United</div><div>Available channels · Sky Sports Main Event</div></div>`;
test("Premier League fixture picture replaces visible title/channel text but preserves date and local-day notice; failed picture restores text", async () => {
  const container = win.document.createElement("div") as unknown as HTMLElement;
  win.document.body.appendChild(container as never);
  const root = createRoot(container);
  try {
    await act(async () => root.render(<PremierLeagueFixtureRow html={html} pictures={[picture]} />));
    expect(container.querySelector("img")?.getAttribute("src")).toBe(picture.url);
    expect(container.textContent).toContain("Sun 20 Dec · 16:30 UK");
    expect(container.textContent).toContain("Different local day");
    expect(container.textContent).not.toContain("Available channels");
    await act(async () => container.querySelector("img")!.dispatchEvent(new win.Event("error") as unknown as Event));
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toContain("Available channels · Sky Sports Main Event");
  } finally { await act(async () => root.unmount()); container.remove(); }
});
test("existing text listings remain unchanged when no picture matches", async () => {
  const container = win.document.createElement("div") as unknown as HTMLElement;
  const root = createRoot(container);
  try {
    await act(async () => root.render(<PremierLeagueFixtureRow html={html} pictures={[]} />));
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toContain("Arsenal v Manchester United");
    expect(container.textContent).toContain("Available channels");
  } finally { await act(async () => root.unmount()); }
});
test("NFL picture-only guide hides the two unpictured matches and keeps pictured fixtures", async () => {
  const container = win.document.createElement("div") as unknown as HTMLElement;
  const root = createRoot(container);
  const unpictured = ["Jets at Oilers", "Jaguars at Cowboys"].map((title) => html.replace("Arsenal v Manchester United", title));
  try {
    await act(async () => root.render(<>
      <PremierLeagueFixtureRow html={html} pictures={[picture]} whole hideUnpictured />
      {unpictured.map((row) => <PremierLeagueFixtureRow key={row} html={row} pictures={[picture]} whole hideUnpictured />)}
    </>));
    expect(container.querySelectorAll("img")).toHaveLength(1);
    expect(container.textContent).not.toContain("Jets at Oilers");
    expect(container.textContent).not.toContain("Jaguars at Cowboys");
    expect(container.children).toHaveLength(1);
  } finally { await act(async () => root.unmount()); }
});
test("Trophy grid crop is uncapped while full-frame pictures stay contained", async () => {
  const container = win.document.createElement("div") as unknown as HTMLElement;
  const root = createRoot(container);
  try {
    await act(async () => root.render(<PremierLeagueFixtureRow html={html} pictures={[{ ...picture, crop: { x: 0.5, y: 0, width: 0.5, height: 0.5 } }]} />));
    const image = container.querySelector("img")!;
    expect(image.style.maxWidth).toBe("none");
    expect(image.style.width).toBe("200%");
    expect(image.style.left).toBe("-100%");
    await act(async () => root.render(<PremierLeagueFixtureRow html={html} pictures={[{ ...picture, crop: { x: 0, y: 0, width: 1, height: 1 } }]} />));
    expect(container.querySelector("img")!.style.objectFit).toBe("");
    expect(container.querySelector("img")!.className).toContain("object-contain");
  } finally { await act(async () => root.unmount()); }
});
test("Rugby Pass shows each posted picture once and complete, never cut into matches", async () => {
  const row = (title: string, time: string) => `<div data-tz-row="1" data-tz-utc="${ukListingInstant(picture.date, time)}"><div>${time} UK</div><div data-tz-name="1">${title}</div></div>`;
  const shared = "22222222-2222-2222-2222-222222222222/0.png";
  const crop = { x: 0.1, y: 0.3, width: 0.7, height: 0.2 };
  const pictures = [
    { ...picture, title: "Exeter Chiefs v Saracens", time: "15:05", path: shared, crop },
    { ...picture, title: "Bath Rugby v Leicester Tigers", time: "17:30", path: shared, crop: { ...crop, y: 0.5 } },
    { ...picture, title: "Munster v Leinster", time: "19:45" },
  ];
  const items = [row("Exeter Chiefs v Saracens", "15:05"), row("Bath Rugby v Leicester Tigers", "17:30"), row("Munster v Leinster", "19:45"), row("Pau v Clermont", "13:00")];
  expect([...repeatedPictureRows(items, pictures)]).toEqual([1]);
  const container = win.document.createElement("div") as unknown as HTMLElement;
  const root = createRoot(container);
  try {
    await act(async () => root.render(<PremierLeagueFixtureRow html={items[0]!} pictures={pictures} whole />));
    const image = container.querySelector("img")!;
    expect(image.style.width).toBe("");
    expect(image.className).toContain("object-contain");
  } finally { await act(async () => root.unmount()); }
});

test("fixture cards use start-time order and keep saved channel order for identical starts", () => {
  const row = (title: string, time: string, channel: string) => `<div data-tz-row="1" data-tz-utc="${ukListingInstant(picture.date, time)}"><div>${time} UK</div><div data-tz-name="1">${title}</div><div>Available channels · ${channel}</div></div>`;
  const late = row("Munster v Leinster", "19:45", "Rugby Pass 01");
  const sameTimeSecond = row("Benetton Treviso v Zebre", "13:00", "Rugby Pass 03");
  const sameTimeFirst = row("Pau v Clermont", "13:00", "Rugby Pass 02");
  expect(sortFixtureRowsByStart([late, sameTimeSecond, sameTimeFirst])).toEqual([sameTimeSecond, sameTimeFirst, late]);
});

test("search opens the matching later event rather than the first entry", () => {
  const other = html.replace("Arsenal v Manchester United", "Chelsea v Liverpool");
  expect(searchedFixtureRow([other, html], "Manchester Arsenal", [], false)).toBe(1);
  expect(searchedFixtureRow([other, html], "No such event", [], false)).toBe(-1);
  expect(searchedFixtureRow([other, html], "", [], false)).toBe(-1);
});
test("search for a second match opens the visible shared whole picture", () => {
  const first = html.replace("Arsenal v Manchester United", "Exeter v Saracens");
  const second = html.replace("Arsenal v Manchester United", "Bath v Leicester");
  const pictures = [
    { ...picture, title: "Exeter v Saracens" },
    { ...picture, title: "Bath v Leicester" },
  ];
  expect(searchedFixtureRow([first, second], "Bath Leicester", pictures, true)).toBe(0);
  expect(searchedFixtureRow([first, second], "Bath Leicester", pictures, false)).toBe(1);
});

test("a postponed fixture is dimmed with a large red banner and is not clickable", async () => {
  const container = win.document.createElement("div") as unknown as HTMLElement;
  const root = createRoot(container);
  try {
    await act(async () => root.render(<PremierLeagueFixtureRow html={html} pictures={[picture]} postponed onPostpone={() => { throw new Error("postponed cards must not open the action"); }} />));
    expect(container.querySelector('[data-testid="fixture-postponed-banner"]')?.textContent).toBe("Postponed");
    expect(container.querySelector('[data-testid="fixture-postponed-banner"] > div')?.className).toContain("bg-red-700/95");
    expect(container.querySelector('[data-testid="premier-league-fixture-picture"] > div')?.className).toContain("opacity-50");
    expect(container.querySelector("button")).toBeNull();
  } finally { await act(async () => root.unmount()); container.remove(); }
});

test("an admin fixture click selects that picture for the confirmation dialog", async () => {
  const container = win.document.createElement("div") as unknown as HTMLElement;
  const root = createRoot(container);
  let selected = "";
  try {
    await act(async () => root.render(<PremierLeagueFixtureRow html={html} pictures={[picture]} onPostpone={(p) => { selected = p.path; }} />));
    const button = container.querySelector("button")!;
    expect(button.getAttribute("aria-label")).toBe(`Postpone ${picture.title}`);
    await act(async () => button.click());
    expect(selected).toBe(picture.path);
    expect(container.querySelector('[data-testid="fixture-postponed-banner"]')).toBeNull();
  } finally { await act(async () => root.unmount()); container.remove(); }
});

test("a postponed bot picture shows its date and red banner without a invented kick-off", async () => {
  const container = win.document.createElement("div") as unknown as HTMLElement;
  const root = createRoot(container);
  const postponed = { ...picture, title: "Forest Green Rovers vs Barrow", date: "Saturday, 2 January 2027", time: "POSTPONED", postponed: true };
  try {
    await act(async () => root.render(<PremierLeagueFixtureRow html="" pictures={[]} picture={postponed} whole />));
    expect(container.querySelector("img")?.getAttribute("alt")).toBe(postponed.title);
    expect(container.textContent).toContain(postponed.date);
    expect(container.querySelector('[data-testid="fixture-postponed-banner"]')?.textContent).toContain("Postponed");
    expect(container.querySelector(".opacity-50")).not.toBeNull();
    expect(container.textContent).not.toContain("00:00");
    expect(container.querySelector("button")).toBeNull();
  } finally { await act(async () => root.unmount()); }
});
