import { render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import type { Club } from "../../server/src/api.ts";
import { UPGRADES, type Levels } from "../../server/src/game/club.ts";
import { SETTINGS } from "../../server/src/game/settings.ts";
import { Ground } from "../src/clubs/Ground.tsx";
import { shownLevels, stageOf } from "../src/clubs/stage.ts";
import { LocaleProvider } from "../src/i18n/useLocale.tsx";
import { card, joined, SQUIRRELS, visited } from "./helpers/clubs.ts";

const LAST = SETTINGS.club.upgrades.maxLevel;
const NONE: Levels = { stadium: 0, coach: 0, manager: 0 };
const at = (levels: Partial<Levels>): Club => {
  return joined(SQUIRRELS, "member", { levels: { ...NONE, ...levels } });
};
const show = (club: Club) => render(<LocaleProvider><Ground club={club} onOpen={() => {}} /></LocaleProvider>);
/** The drawing of one upgrade, without the generated names of its gradients and its label. Written without a page: there are three hundred of them. */
const written = (levels: Partial<Levels>) => renderToStaticMarkup(<LocaleProvider><Ground club={at(levels)} onOpen={() => {}} /></LocaleProvider>);
const drawings = (levels: Partial<Levels>) => {
  const page = written(levels);
  return Object.fromEntries(UPGRADES.map((upgrade) => {
    const start = page.indexOf(`data-upgrade="${upgrade}"`);
    expect(start).toBeGreaterThan(0);
    return [upgrade, page.slice(start, page.indexOf("</button>", start)).replace(/(id="|url\(#)[^")]*/g, "$1").replace(/aria-label="[^"]*"/, "")];
  }));
};

test("an upgrade changes its look ten times, at regular levels, the last one for the last level", () => {
  const stages = Array.from({ length: LAST + 1 }, (_, level) => stageOf(level));
  const changes = Array.from({ length: 11 }, (_, stage) => stages.indexOf(stage));
  expect(changes).toEqual(Array.from({ length: 11 }, (_, stage) => (stage * LAST) / 10));
  expect(Math.max(...stages)).toBe(10);
});

test("the ground shows the coach, the manager and the stadium, and no player", () => {
  show(at({ coach: 3, manager: 12, stadium: 20 }));
  expect(screen.getAllByRole("img").map((image) => image.getAttribute("aria-label"))).toEqual([
    "The stadium, level 20", "The director, level 12", "The coach, level 3",
  ]);
});

// The stadium fills up with every level. The staff do not pile anything up: a club finds someone better every ten levels.
test.each([["stadium", LAST + 1], ["coach", 11], ["manager", 11]] as const)("the levels of the %s change its drawing, and only its own: %i drawings", (upgrade, count) => {
  const others = UPGRADES.filter((other) => other !== upgrade);
  const seen = new Set<string>();
  const rest = new Set<string>();
  for (let level = 0; level <= LAST; level++) {
    const drawn = drawings({ [upgrade]: level });
    seen.add(drawn[upgrade]!);
    rest.add(others.map((other) => drawn[other]).join(""));
  }
  expect(seen.size).toBe(count);
  expect(rest.size).toBe(1);
});

test("supporters come at every level, up to a full house", () => {
  const crowd = Array.from({ length: LAST + 1 }, (_, stadium) => written({ stadium }).split("data-supporter").length - 1);
  expect(crowd[0]).toBe(0);
  for (const [level, people] of crowd.slice(1).entries()) expect(people, `level ${level + 1}`).toBeGreaterThan(crowd[level]!);
  expect(crowd[LAST]).toBe(150);
});

test("the pitch is mud at first, and only the pitch of the last level has golden lines", () => {
  const scenery = (stadium: number) => /<svg class="turf".*?<\/svg>/.exec(written({ stadium }))![0];
  const golden = Array.from({ length: LAST + 1 }, (_, level) => scenery(level).includes("#ffcf33"));
  expect(golden.indexOf(true)).toBe(LAST);
  expect(scenery(0)).toContain("#6e4520");
  expect(scenery(LAST)).not.toContain("#6e4520");
});

test("a visitor sees the staff at the level of a club run by players", () => {
  show(visited(SQUIRRELS, { levels: { stadium: 20, coach: 3, manager: 12 } }));
  expect(screen.getAllByRole("img").map((image) => image.getAttribute("aria-label"))).toEqual(["The stadium, level 20", "The director, level 12", "The coach, level 3"]);
});

test("a club run by the game looks as strong as its league, and tells no level to visitors", () => {
  const at = (level: number, stadium = 0) => stageOf(shownLevels({ game: "nap", league: { level, division: 1, rank: 1 }, levels: { ...NONE, stadium } }).stadium);
  expect([1, 2, 3, 4, 9].map((level) => at(level))).toEqual([6, 3, 1, 0, 0]);
  expect(at(2, 80)).toBe(8);
  expect(shownLevels({ ...SQUIRRELS, levels: NONE })).toEqual(NONE);
  show(visited(card("nap"), { levels: NONE }));
  expect(screen.getAllByRole("img").map((image) => image.getAttribute("aria-label"))).toEqual(["Stadium", "Director", "Coach"]);
  expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual(["Line-up"]);
});

test("the shirt, the line-up and the crest stand in the picture: everybody sees them, only those who may press them do", () => {
  const names = () => screen.queryAllByRole("button").map((button) => button.textContent);
  const { unmount } = show(joined(SQUIRRELS, "president"));
  expect(names()).toEqual(expect.arrayContaining(["Crest, words and door", "Line-up"]));
  unmount();
  show(visited(SQUIRRELS));
  expect(names()).toEqual(["", "", "", "Line-up"]);
  expect(document.querySelector(".fence svg")).toBeTruthy();
  expect(document.querySelector(".crest-board .crest")).toBeTruthy();
});
