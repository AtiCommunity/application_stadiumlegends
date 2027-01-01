import { expect, test } from "vitest";
import { checkNickname } from "../src/accounts/nickname.ts";

const keyOf = (raw: string) => {
  const checked = checkNickname(raw);
  if (typeof checked === "string") throw new Error(`${raw} is refused: ${checked}`);
  return checked.key;
};

test.each([
  ["abc", "abc"],
  ["  Zoé  ", "Zoé"],
  ["Jean   Mi", "Jean Mi"],
  ["L\u2019\u00c9clair", "L'\u00c9clair"],
  ["Zoe\u0301", "Zo\u00e9"],
  ["a".repeat(20), "a".repeat(20)],
  ["13", null],
  ["Number 13", "Number 13"],
])("%j is kept as %j", (raw, nickname) => {
  const checked = checkNickname(raw);
  expect(typeof checked === "string" ? null : checked.nickname).toBe(nickname);
});

test.each([
  ["ab", "length"],
  ["  a  ", "length"],
  ["", "length"],
  ["a".repeat(21), "length"],
  ["a<b>c", "characters"],
  ["Zoé\u202e", "characters"],
  ["Маша", "characters"],
  ["goal\u26bd", "characters"],
  ["a\nbc", "characters"],
  ["- _ '", "characters"],
])("%j is refused: %s", (raw, reason) => {
  expect(checkNickname(raw)).toBe(reason);
});

test("case, accents and separators do not make another nickname", () => {
  expect(new Set(["Jean-Mi", "jean mi", "JEANMI", "J\u00e9an_M\u00ef", "jean'mi"].map(keyOf))).toEqual(new Set(["jeanmi"]));
  expect(keyOf("S\u00f8ren \u0152uf")).toBe("sorenoeuf");
  expect(keyOf("Jean Mi 2")).not.toBe(keyOf("Jean Mi"));
});

test.each(["Hitler", "h1tl3r", "H-i-t-l-e-r", "Fuuuuck off", "Connard 13", "Sale pute", "Putes", "Admin", "The Moderator", "Stadium Legends"])(
  "%s is refused", (raw) => {
    expect(checkNickname(raw)).toBe("refused");
  });

test.each(["Scunthorpe", "Ignazio", "Abricot", "Computer", "Montenegro", "Therapist", "Dispute", "Nigeria", "Cassandra", "Cockpit"])(
  "%s is an innocent word", (raw) => {
    expect(checkNickname(raw)).toMatchObject({ nickname: raw });
  });
