import { expect, test } from "bun:test";
import { NEW_CONTENT_TABS, newContentTabForTalkSlug, newContentTotal, resolveNewContentTab } from "../src/lib/new-content-tabs";

test("Movies and Series follow Welcome before the TV tabs", () => {
  expect(NEW_CONTENT_TABS).toEqual(["welcome", "movies", "series", "channel", "category"]);
});

test("New Content defaults to Welcome and accepts the four content tabs", () => {
  expect(resolveNewContentTab(undefined, true)).toBe("welcome");
  expect(resolveNewContentTab("channel", true)).toBe("channel");
  expect(resolveNewContentTab("category", true)).toBe("category");
  expect(resolveNewContentTab("movies", true)).toBe("movies");
  expect(resolveNewContentTab("series", true)).toBe("series");
  expect(resolveNewContentTab("unknown", true)).toBe("welcome");
});

test("Movies and Series tabs are withheld from users without poster access", () => {
  expect(resolveNewContentTab("movies", false)).toBe("welcome");
  expect(resolveNewContentTab("series", false)).toBe("welcome");
  expect(resolveNewContentTab("category", false)).toBe("category");
});

test("navigation totals the unread section counts without exposing posters to other roles", () => {
  const counts = { channels: 3, categories: 4, movies: 2, series: 21 };
  expect(newContentTotal(counts, true)).toBe(30);
  expect(newContentTotal(counts, false)).toBe(7);
  expect(newContentTotal({ channels: 0, categories: 0, movies: 0, series: 0 }, true)).toBe(0);
});

test("navigation tooltip total retains the exact count above 99", () => {
  const counts = { channels: 5, categories: 2, movies: 70, series: 50 };
  expect(newContentTotal(counts, true)).toBe(127);
  expect(newContentTotal(counts, false)).toBe(7);
});

test("old Talk poster links map to their New Content tabs", () => {
  expect(newContentTabForTalkSlug("new-films")).toBe("movies");
  expect(newContentTabForTalkSlug("new-series")).toBe("series");
  expect(newContentTabForTalkSlug("general")).toBeNull();
});
