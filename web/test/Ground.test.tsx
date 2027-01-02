import { render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import type { Club } from "../../server/src/api.ts";
import { UPGRADES, type Levels } from "../../server/src/game/club.ts";
import { SETTINGS } from "../../server/src/game/settings.ts";
import { Ground } from "../src/clubs/Ground.tsx";
import { stageOf } from "../src/clubs/stage.ts";
import { LocaleProvider } from "../src/i18n/useLocale.tsx";
import { joined, SQUIRRELS, visited } from "./helpers/clubs.ts";

const LAST = SETTINGS.club.upgrades.maxLevel;
const NONE: Levels = { stadium: 0, coach: 0, manager: 0 };
const at = (levels: Partial<Levels>): Club => {
  const club = joined(SQUIRRELS);
  return { ...club, inside: { ...club.inside!, levels: { ...NONE, ...levels } } };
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

test.each(UPGRADES)("every level of the %s changes its drawing, and only its own", (upgrade) => {
  const others = UPGRADES.filter((other) => other !== upgrade);
  const seen = new Set<string>();
  const rest = new Set<string>();
  for (let level = 0; level <= LAST; level++) {
    const drawn = drawings({ [upgrade]: level });
    seen.add(drawn[upgrade]!);
    rest.add(others.map((other) => drawn[other]).join(""));
  }
  expect(seen.size).toBe(LAST + 1);
  expect(rest.size).toBe(1);
});

test("supporters come at every level, up to a full house", () => {
  const crowd = Array.from({ length: LAST + 1 }, (_, stadium) => written({ stadium }).split("data-supporter").length - 1);
  expect(crowd[0]).toBe(0);
  for (const [level, people] of crowd.slice(1).entries()) expect(people, `level ${level + 1}`).toBeGreaterThan(crowd[level]!);
  expect(crowd[LAST]).toBe(150);
});

test("the pitch is mud at first, and only the pitch of the last level has golden lines", () => {
  const scenery = (stadium: number) => /<svg class="scenery".*?<\/svg>/.exec(written({ stadium }))![0];
  const golden = Array.from({ length: LAST + 1 }, (_, level) => scenery(level).includes("#ffcf33"));
  expect(golden.indexOf(true)).toBe(LAST);
  expect(scenery(0)).toContain("#6e4520");
  expect(scenery(LAST)).not.toContain("#6e4520");
});

test("a visitor, who does not know the levels, sees no staff", () => {
  show(visited(SQUIRRELS));
  expect(screen.queryAllByRole("img")).toHaveLength(0);
});

test("the shirt, the line-up and the crest stand in the picture: everybody sees them, only those who may press them do", () => {
  const names = () => screen.queryAllByRole("button").map((button) => button.textContent);
  const { unmount } = show(joined(SQUIRRELS, "president"));
  expect(names()).toEqual(expect.arrayContaining(["Crest, words and door", "Line-up"]));
  unmount();
  show(visited(SQUIRRELS));
  expect(names()).toEqual([]);
  expect(document.querySelector(".fence svg")).toBeTruthy();
  expect(document.querySelector(".crest-board .crest")).toBeTruthy();
});
