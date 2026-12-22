import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { passwordPhonetic } from "../src/lib/password-phonetic";
import { PasswordPhonetic } from "../src/components/app/PasswordPhonetic";

test("BM Player spelling distinguishes capitals, lowercase and similar-looking digits", () => {
  expect(passwordPhonetic("AaIlO01!")).toBe("Capital Alfa · Lowercase Alfa · Capital India · Lowercase Lima · Capital Oscar · Number zero · Number one · exclamation mark");
});
test("spelling keeps symbol order, spaces and repeated characters", () => {
  expect(passwordPhonetic("a a@#£/_\\")).toBe("Lowercase Alfa · space · Lowercase Alfa · at sign · hash · pound sign · forward slash · underscore · backslash");
  expect(passwordPhonetic("22")).toBe("Number two · Number two");
  expect(passwordPhonetic("é")).toBe("Character é (U+00E9)");
});
test("hidden and missing passwords never render their spelling", () => {
  expect(renderToStaticMarkup(<PasswordPhonetic password="Aa01!" visible={false} />)).toBe("");
  expect(renderToStaticMarkup(<PasswordPhonetic password={null} visible />)).toBe("");
  expect(renderToStaticMarkup(<PasswordPhonetic password="Aa01!" visible />)).toContain(passwordPhonetic("Aa01!"));
});