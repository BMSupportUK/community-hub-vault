import { expect, test } from "bun:test";
import { orderPlayerThemes } from "../src/lib/player-theme-order";

test("theme categories and names within each category are alphabetical regardless of case", () => {
  const items = [
    { id: "spurs", name: "Tottenham Hotspur", grp: "Football" },
    { id: "soccer", name: "Sensible Soccer", grp: "Gaming" },
    { id: "bluey", name: "Bluey", grp: "TV Shows" },
    { id: "arsenal", name: "arsenal", grp: "Football" },
    { id: "panda", name: "Samurai Panda", grp: "Anime" },
    { id: "cannon", name: "Cannon Fodder", grp: "Gaming" },
    { id: "cat", name: "Joyful Cat", grp: "Anime" },
  ];
  const ordered = orderPlayerThemes(items);
  expect([...new Set(ordered.map(t => t.grp))]).toEqual(["Anime", "Football", "Gaming", "TV Shows"]);
  expect(ordered.map(t => t.id)).toEqual(["cat", "panda", "arsenal", "spurs", "cannon", "soccer", "bluey"]);
  expect(items[0]?.id).toBe("spurs");
});

test("duplicate theme names have a stable order without losing themes", () => {
  expect(orderPlayerThemes([
    { id: "b", name: "Blue", grp: "Colours" },
    { id: "a", name: "Blue", grp: "Colours" },
  ]).map(t => t.id)).toEqual(["a", "b"]);
  expect(orderPlayerThemes([])).toEqual([]);
});