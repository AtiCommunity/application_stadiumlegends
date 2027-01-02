import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import type { ClubBadge, Match } from "../../server/src/api.ts";
import { COLOURS, SHIRT_COLOURS, SHIRT_PATTERNS, type ShirtDesign } from "../../server/src/content/clubs.ts";
import { Character } from "../src/character/Character.tsx";
import type { Kit } from "../src/character/kit.tsx";
import { shirtOf, shirtOn, shirts } from "../src/matches/shirts.ts";
import { card } from "./helpers/clubs.ts";
import { MATCH } from "./helpers/match.ts";
import { LOOK } from "./helpers/server.ts";

const WHITE = SHIRT_COLOURS.length - 2;
const SHIRT: ShirtDesign = { pattern: "hoops", colours: 2, trim: WHITE };
const wearing = (shirt: ShirtDesign | null, colours = 0): ClubBadge => ({ ...card("nap"), game: null, name: "X", crest: { shape: 0, colours, symbol: "nap" }, shirt });
const play = (home: ClubBadge, away: ClubBadge) => shirts({ ...MATCH, home: { ...MATCH.home, club: home }, away: { ...MATCH.away, club: away } } satisfies Match);

test("a club that designed nothing wears the colours of its crest", () => {
  expect(shirtOf(wearing(null, 4)).cloth).toEqual(COLOURS[4]);
  expect(shirtOf(wearing(SHIRT, 4)).cloth).toEqual(SHIRT_COLOURS[2]);
});

test("both sides keep their own shirt, unless they look alike: the visitors then change", () => {
  expect(play(wearing(SHIRT), wearing({ ...SHIRT, colours: 5 })).away.cloth).toEqual(SHIRT_COLOURS[5]);
  expect(play(wearing(SHIRT), wearing({ ...SHIRT, pattern: "dots" })).away.cloth).toEqual(SHIRT_COLOURS[WHITE]);
  const white = wearing({ ...SHIRT, colours: WHITE });
  expect(play(white, white).away.cloth).not.toEqual(SHIRT_COLOURS[WHITE]);
});

test("every pattern has its own drawing, which the content policy allows", () => {
  const drawings = SHIRT_PATTERNS.map((pattern) => {
    const { container, unmount } = render(<Character look={LOOK} shirt={shirtOf(wearing({ ...SHIRT, pattern }))} label="Zoé" />);
    expect(container.innerHTML).not.toMatch(/style=|data:|href=/);
    const drawing = container.querySelector("[data-pattern]")!.innerHTML;
    unmount();
    return drawing;
  });
  expect(new Set(drawings).size).toBe(SHIRT_PATTERNS.length);
});

test("a player wears their own number, and whoever has no club none", () => {
  const drawn = (shirt?: Kit) => {
    const { container, unmount } = render(<Character look={LOOK} shirt={shirt} label="Zoé" />);
    const number = container.querySelector("[data-number]");
    unmount();
    return number && [number.getAttribute("data-number"), number.querySelectorAll("path").length];
  };
  // Each digit is drawn twice: its outline, then itself.
  expect(drawn(shirtOn({ club: card("nap"), number: 7 }))).toEqual(["7", 2]);
  expect(drawn(shirtOn({ club: card("nap"), number: 42 }))).toEqual(["42", 4]);
  expect(drawn()).toBeNull();
});
