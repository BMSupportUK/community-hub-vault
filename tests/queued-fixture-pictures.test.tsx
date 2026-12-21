import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { QueuedFixturePictures, queuedFixturePictures } from "../src/components/app/QueuedFixturePictures";

const attachment = { url: "https://cdn.discordapp.com/attachments/123/456/image.png", filename: "image.png", size: 12000 };
const listing = "**## DAZN**\n\nMonday, 21st December\n\nChelsea vs. Aston Villa\n- 21-12-2026 7:57 PM until 21-12-2026 10:17 PM - Dazn 2 HD";

test("older normal bot listings with saved logo attachments show no pictures or fixture actions", () => {
  expect(queuedFixturePictures([attachment], listing)).toEqual([]);
  expect(renderToStaticMarkup(<QueuedFixturePictures attachments={[attachment]} rawText={listing} />)).toBe("");
});

test("named provider logos are hidden even when the post has a short caption", () => {
  const logo = { ...attachment, filename: "dazn_logo.png" };
  expect(queuedFixturePictures([logo], "DAZN")).toEqual([]);
  expect(renderToStaticMarkup(<QueuedFixturePictures attachments={[logo]} rawText="DAZN" />)).toBe("");
});

test("genuine short-caption fixture posts retain their picture preview", () => {
  expect(queuedFixturePictures([attachment], "20/12/2026")).toEqual([attachment]);
  expect(renderToStaticMarkup(<QueuedFixturePictures attachments={[attachment]} rawText="20/12/2026" />)).toContain('alt="Fixture card: image.png"');
});