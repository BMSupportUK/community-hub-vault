import { describe, expect, test } from "bun:test";
import { FILE_MANAGER_PARTS, fileManagerRouteReady, isAmazonListingUrl, parseFileManagerRoute } from "../src/lib/file-manager-route";

const fm = "https://www.amazon.co.uk/dp/B0TEST0001";
const fc = "https://www.amazon.co.uk/dp/B0TEST0002";

describe("File Commander route visibility", () => {
  test("unknown-app permission comes before sending the installer", () => {
    expect(FILE_MANAGER_PARTS.map((part) => part.id)).toEqual(["manager", "commander", "developer", "allow", "send", "install"]);
  });
  test("hidden until switched on", () => {
    expect(fileManagerRouteReady({ enabled: false, fileManagerUrl: fm, fileCommanderUrl: fc })).toBe(false);
  });
  test("hidden while either Amazon listing is missing", () => {
    expect(fileManagerRouteReady({ enabled: true, fileManagerUrl: fm, fileCommanderUrl: "" })).toBe(false);
    expect(fileManagerRouteReady({ enabled: true, fileManagerUrl: "", fileCommanderUrl: fc })).toBe(false);
  });
  test("shown when on with both listings", () => {
    expect(fileManagerRouteReady({ enabled: true, fileManagerUrl: fm, fileCommanderUrl: fc })).toBe(true);
  });
  test("only https Amazon pages count as listings", () => {
    expect(isAmazonListingUrl("http://www.amazon.co.uk/dp/x")).toBe(false);
    expect(isAmazonListingUrl("https://evil.example/amazon.co.uk")).toBe(false);
    expect(isAmazonListingUrl("https://www.amazon.com/dp/x")).toBe(true);
  });
  test("unsaved setting starts off", () => {
    expect(parseFileManagerRoute(null).enabled).toBe(false);
  });
});
