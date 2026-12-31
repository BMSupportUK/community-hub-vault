import { expect, test } from "bun:test";
import { findPdfMatches, type PdfSearchItem } from "../src/lib/pdf-document-search";
const item = (str: string): PdfSearchItem => ({ str, transform: [1, 0, 0, 1, 0, 0], width: 10, height: 10 });
test("finds channel names across text runs and pages ignoring case", () => {
  const pages = [[item("Sky Sports"), item("Football")], [item("Sky Sports Football")]];
  expect(findPdfMatches(pages, "  SKY sports   football  ").map((match) => match.page)).toEqual([1, 2]);
  expect(findPdfMatches(pages, "Sky Sports Football")[0]?.items).toHaveLength(2);
});
test("finds repeated channels and returns no results for absent or blank search", () => {
  const pages = [[item("NFL Network; NFL Redzone")]];
  expect(findPdfMatches(pages, "NFL")).toHaveLength(2);
  expect(findPdfMatches(pages, "missing")).toEqual([]);
  expect(findPdfMatches(pages, "  ")).toEqual([]);
});