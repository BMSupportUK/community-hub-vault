import { expect, test } from "bun:test";
import { parseSportsListingBlock } from "../src/lib/sports-listing-format";

const POST = `US | NFL Sunday Ticket

NFL 02: 9:30am ET | 2:30pm UK

Patriots at Lions

NFL 03: 1pm ET | 6pm ET

Chiefs at Falcons

NFL 12: 4:25pm ET | 9:25pm ET

49ers at Cowboys

NFL 13: SNF 8:20pm ET | 1:20am ET

Steelers at Bengals`;

test("NFL Sunday Ticket imports when the UK clock is mislabelled ET", () => {
  const ev = parseSportsListingBlock(POST);
  expect(ev.map((e) => e.title)).toEqual(["Patriots at Lions", "Chiefs at Falcons", "49ers at Cowboys", "Steelers at Bengals"]);
  expect(ev.map((e) => e.channels)).toEqual([["NFL 02"], ["NFL 03"], ["NFL 12"], ["NFL 13"]]);
  expect(ev.map((e) => e.time)).toEqual(["2:30pm", "6pm", "9:25pm", "1:20am UK"]);
});

test("NFL Sunday Ticket row with the fixture after the UK clock", () => {
  const ev = parseSportsListingBlock(`US | NFL Sunday Ticket
NFL 13: 4:25pm ET | 9:25pm UK
Broncos at Raiders
NFL 14: SNF 4:25pm ET | 9:05pm UK Cowboys at Rams`);
  expect(ev.map((e) => e.title)).toEqual(["Broncos at Raiders", "Cowboys at Rams"]);
  expect(ev.map((e) => e.channels)).toEqual([["NFL 13"], ["NFL 14"]]);
  expect(ev.map((e) => e.time)).toEqual(["9:25pm", "9:05pm"]);
});

test("same-row NFL fixture still imports when the UK clock is mislabelled ET", () => {
  const ev = parseSportsListingBlock("US | NFL Sunday Ticket\nNFL 06: 1pm ET | 6pm ET Browns at Giants");
  expect(ev).toEqual([{ date: null, time: "6pm", title: "Browns at Giants", channels: ["NFL 06"] }]);
});
