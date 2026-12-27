import { afterAll, expect, test } from "bun:test";
import { Window } from "happy-dom";
import { guidePictureRevision, sportsGuideLiveOptions } from "../src/lib/sports-guide-live";
const globals = globalThis as Record<string, unknown>;
const names = ["window", "document", "navigator"];
const saved = Object.fromEntries(names.map(name => [name, globals[name]]));
const win = new Window({ url: "http://localhost:8080" });
Object.assign(globals, { window: win, document: win.document, navigator: win.navigator });
const { QueryClient, QueryObserver, focusManager } = await import("@tanstack/react-query");
afterAll(() => { Object.assign(globals, saved); win.happyDOM.abort(); });

test("open guide polls new fixture cards without navigation and fetches their pictures despite a fresh old picture cache", async () => {
  focusManager.setFocused(true);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 30 * 60 * 1000 } } });
  const oldGuide = { body: "Original fixture", updated_at: "unchanged", fixture_cards: [{ path: "old.png" }] };
  const newGuide = { body: "Imported fixture", updated_at: "unchanged", fixture_cards: [{ path: "new.png" }] };
  let savedGuide = oldGuide;
  client.setQueryData(["pictures", guidePictureRevision(oldGuide)], ["old.png"]);
  const observer = new QueryObserver(client, {
    queryKey: ["open-guide"], queryFn: async () => savedGuide, ...sportsGuideLiveOptions,
  });
  let unsubscribe = () => {};
  try {
    await new Promise<void>((resolve, reject) => {
      unsubscribe = observer.subscribe(result => {
        if (result.data?.body === oldGuide.body) savedGuide = newGuide;
        if (result.data?.body === newGuide.body) {
          void client.fetchQuery({
            queryKey: ["pictures", guidePictureRevision(result.data)],
            queryFn: async () => result.data!.fixture_cards.map(card => card.path),
            staleTime: 30 * 60 * 1000,
          }).then(paths => {
            try { expect(paths).toEqual(["new.png"]); expect(result.data?.body).toBe("Imported fixture"); resolve(); }
            catch (error) { reject(error); }
          }, reject);
        }
      });
    });
    expect(client.getQueryData(["pictures", guidePictureRevision(oldGuide)])).toEqual(["old.png"]);
  } finally { unsubscribe(); client.clear(); focusManager.setFocused(undefined); }
}, 25_000);

test("picture-only replacements and grid crops change the image cache revision even without a new update timestamp", () => {
  const original = { updated_at: "same", fixture_cards: [{ path: "same.png", crop: { x: 0 } }] };
  expect(guidePictureRevision({ ...original, fixture_cards: [{ path: "replacement.png" }] })).not.toBe(guidePictureRevision(original));
  expect(guidePictureRevision({ ...original, fixture_cards: [{ path: "same.png", crop: { x: 0.5 } }] })).not.toBe(guidePictureRevision(original));
  expect(guidePictureRevision(structuredClone(original))).toBe(guidePictureRevision(original));
  expect(sportsGuideLiveOptions.refetchOnWindowFocus).toBe(true);
  expect(sportsGuideLiveOptions.refetchOnReconnect).toBe(true);
});
