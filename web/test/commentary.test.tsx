import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { CLUBS } from "../../server/src/content/clubs.ts";
import { FORMATION } from "../../server/src/game/formation.ts";
import { ACTIONS, type Lineup } from "../../server/src/game/match.ts";
import { SETTINGS } from "../../server/src/game/settings.ts";
import { en, type MessageKey } from "../src/i18n/en.ts";
import { fr } from "../src/i18n/fr.ts";
import { translate } from "../src/i18n/index.ts";
import { Crest } from "../src/matches/Crest.tsx";
import { clubName } from "../src/matches/club.ts";
import { momentText } from "../src/matches/commentary.ts";
import { badge } from "./helpers/clubs.ts";

const { lines, breakLines } = SETTINGS.match;
const languages = [["en", en], ["fr", fr]] as const;
const numbered = (texts: Record<string, string>, prefix: string) =>
  Object.keys(texts).filter((key) => key.startsWith(`${prefix}.`) && /^\d+$/.test(key.slice(prefix.length + 1)));
const keys = (prefix: string, count: number) => Array.from({ length: count }, (_, index) => `${prefix}.${index}`);

test.each(languages)("%s has every line of commentary, and no other", (_, texts) => {
  for (const action of [...ACTIONS, "foul"]) expect(numbered(texts, `match.${action}`).sort()).toEqual(keys(`match.${action}`, lines).sort());
  for (const kind of ["opening", "halfTime", "final.win", "final.draw", "final.loss"]) {
    expect(numbered(texts, `match.${kind}`).sort()).toEqual(keys(`match.${kind}`, breakLines).sort());
  }
});

test.each(languages)("%s: a moment always names someone, and no line is written twice", (_, texts) => {
  const told = Object.entries(texts).filter(([key]) => /^match\..*\.\d+$/.test(key));
  expect(new Set(told.map(([, text]) => text)).size).toBe(told.length);
  for (const [key, text] of told) {
    const names = [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]);
    const moment = [...ACTIONS, "foul"].some((action) => key.startsWith(`match.${action}.`) || Object.keys(SETTINGS.match.special).some((report) => key.startsWith(`match.${report}.${action}.`)));
    for (const name of names) expect(moment ? ["actor", "rival"] : key.startsWith("match.final.") ? ["club"] : [], key).toContain(name);
    if (moment) expect(names.length, key).toBeGreaterThan(0);
  }
});

test("French never puts a word that changes before a vowel in front of a name", () => {
  for (const [key, text] of Object.entries(fr)) {
    if (key.startsWith("match.")) expect(text, key).not.toMatch(/\b(de|que|le|la|du|au|se|ne|si|jusque|lorsque|puisque) \{/i);
  }
});

test("a moment is told with the names of both players", () => {
  const side = (name: string): Lineup => ({ players: FORMATION.map((position, index) => ({ name: `${name}${index}`, position, strength: 50 })) });
  const text = (team: "home" | "away") => momentText(
    (key, params) => translate("en", key, params),
    { minute: 12, side: team, action: "save", line: 1, actor: 9, rival: 0 },
    { home: side("Home"), away: side("Away") },
  );
  expect(text("home")).toBe("Home9 shoots straight at Away0, who says thank you.");
  expect(text("away")).toBe("Away9 shoots straight at Home0, who says thank you.");
});

test("a free kick is told after the foul, with the name of the offender", () => {
  const side = (name: string): Lineup => ({ players: FORMATION.map((position, index) => ({ name: `${name}${index}`, position, strength: 50 })) });
  const text = (team: "home" | "away") => momentText(
    (key, params) => translate("en", key, params),
    { minute: 12, side: team, action: "save", line: 1, actor: 9, rival: 0, foul: { by: 3, line: 0 } },
    { home: side("Home"), away: side("Away") },
  );
  expect(text("home")).toBe("Away3 confuses Home9 with the ball. Free kick! Home9 shoots straight at Away0, who says thank you.");
});

test("every club has a name, a line and a symbol with a name", () => {
  for (const id of Object.keys(CLUBS)) {
    for (const key of [`club.${id}`, `club.${id}.line`, `symbol.${id}`]) expect(en[key as MessageKey], key).toBeTruthy();
  }
});

test("the crests all differ, and the content policy allows them", () => {
  const { container } = render(<>{Object.keys(CLUBS).map((id) => <Crest key={id} design={CLUBS[id]} />)}</>);
  const crests = [...container.querySelectorAll("svg")];
  expect(crests).toHaveLength(48);
  const symbols = crests.map((crest) => crest.querySelector("[data-symbol]")!.innerHTML.replace(/id="[^"]*"/g, "").replace(/url\(#[^)]*\)/g, ""));
  expect(new Set(symbols).size).toBe(48);
  for (const symbol of symbols) expect(symbol).not.toBe("");
  expect(container.innerHTML).not.toMatch(/style=|data:|<style|<script|href=/);
  const ids = [...container.querySelectorAll("[id]")].map((element) => element.id);
  expect(new Set(ids).size).toBe(ids.length);
});

test("a club that left the game has no crest", () => {
  expect(render(<Crest design={undefined} />).container.innerHTML).toBe("");
});

test("a symbol that left the game leaves the rest of the crest", () => {
  const { container } = render(<Crest design={{ shape: 0, colours: 0, symbol: "gone" }} />);
  expect(container.querySelector("[data-symbol]")!.textContent).toBe("");
  expect(container.querySelectorAll("path").length).toBeGreaterThan(2);
});

test("a club is named by its players, or in the language of the reader, with the number of a reserve side", () => {
  const french = (key: MessageKey) => translate("fr", key);
  expect(clubName(french, badge("nap"))).toBe("Olympique de la Sieste");
  expect(clubName(french, badge("nap", 2))).toBe("Olympique de la Sieste 2");
  expect(clubName(french, { ...badge("nap"), game: "gone", crest: null })).toBe("Club perdu");
  expect(clubName(french, { ...badge("nap"), game: null, name: "Les Bidons" })).toBe("Les Bidons");
});
