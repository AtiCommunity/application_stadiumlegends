import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import type { Character, PlayerMatch, Profile } from "../../server/src/api.ts";
import { POSITIONS } from "../../server/src/look.ts";
import { App } from "../src/App.tsx";
import { en } from "../src/i18n/en.ts";
import { fameOf } from "../src/progress/fame.ts";
import { badge, card } from "./helpers/clubs.ts";
import { PROGRESS, RECORD } from "./helpers/progress.ts";
import { PLAYERS } from "./helpers/rankings.ts";
import { LOOK, serve, ZOE } from "./helpers/server.ts";

beforeEach(() => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
  vi.stubGlobal("scrollTo", () => {});
});

const ok = (body: unknown) => ({ status: 200, body });
const ALL = "GET /api/rankings/players?scope=all";
const ADA: Profile = {
  nickname: "Ada d'Été", words: "Raised by goats", position: "defender", look: LOOK, nationality: "FR", number: 9, passingStyle: "mixed", tacklingStyle: "normal", outfit: { head: "colander" }, club: card("nap"), talent: 1234, skills: PROGRESS.skills, rank: 57, level: 4, record: RECORD,
  trophies: [{ season: 3, kind: "podium", rank: 2, club: null }, { season: 1, kind: "promoted", rank: null, club: card("nap") }],
};
const ADDRESS = `/players/${encodeURIComponent(ADA.nickname)}`;

const MATCHES: PlayerMatch[] = [{ match: 7, at: "2027-01-03T12:00:00.000Z", league: true, home: true, opponent: badge("mud"), score: [3, 1], grade: 7.5 }];

function open(path: string, routes: Parameters<typeof serve>[0]) {
  const server = serve({ "GET /api/me": ok(ZOE), ...routes });
  history.replaceState(null, "", path);
  render(<App />);
  return server;
}

test("a profile shows the player, their club and their trophies", async () => {
  open(ADDRESS, { [`GET /api${ADDRESS}`]: ok(ADA) });
  expect(await screen.findByRole("heading", { level: 1, name: ADA.nickname })).toBeTruthy();
  expect(screen.getByRole("img", { name: ADA.nickname })).toBeTruthy();
  for (const text of ["Popularity: level 4", "#57", "1234", "Defender", "Raised by goats", "France", "mixed, normal"]) expect(screen.getByText(text)).toBeTruthy();
  // The same sheet as the reader's own, with what each item gives.
  expect(screen.getByText("Tackling").closest("li")!.textContent).toMatch(/\d/);
  expect(screen.queryByRole("button", { name: en["look.title"] })).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: new RegExp(en["item.colander"]) }));
  expect(screen.getByRole("tooltip").textContent).toMatch(/\+\d+ /);
  await userEvent.click(screen.getByRole("button", { name: en["notebook.trophies"] }));
  const lines = within(await screen.findByRole("dialog", { name: en["profile.trophies"] })).getAllByRole("listitem").map((line) => line.textContent);
  expect(lines).toEqual([expect.stringMatching(/No\. 2 .*Season 3/), expect.stringMatching(/up one league.*Season 1/)]);
});

test.each(POSITIONS)("the career of a %s has the same twelve figures", async (position) => {
  open(ADDRESS, { [`GET /api${ADDRESS}`]: ok({ ...ADA, position }) });
  const played = await screen.findByText("Played");
  expect([...played.closest("dl")!.children].map((figure) => figure.textContent)).toEqual([
    "Played12", "Won5", "Drawn3", "Lost4", "Goals2", "Shots9", "Passes into a shot7", "Dribbles into a shot8", "Attacks stopped17", "Duels won24", "Saves31", "Clean sheets6",
  ]);
});

test("the notebook of the player has their career, and opens their trophies and their matches", async () => {
  open("/", { "GET /api/progress": ok(PROGRESS), "GET /api/players/Zo%C3%A9": ok({ ...ADA, nickname: "Zoé" }), "GET /api/players/Zo%C3%A9/matches": ok({ matches: MATCHES }) });
  expect((await screen.findByText("Duels won")).nextSibling!.textContent).toBe("24");
  await userEvent.click(screen.getByRole("button", { name: en["notebook.trophies"] }));
  const trophies = await screen.findByRole("dialog", { name: en["profile.trophies"] });
  expect(await within(trophies).findAllByRole("listitem")).toHaveLength(2);
  await userEvent.click(within(trophies).getByRole("button", { name: en["popup.close"] }));
  await userEvent.click(screen.getByRole("button", { name: en["notebook.matches"] }));
  const line = await within(await screen.findByRole("dialog", { name: en["notebook.matches"] })).findByRole("link");
  expect(line.getAttribute("href")).toBe("/match/7");
  for (const text of ["graded 7.5", "3 - 1"]) expect(line.textContent).toContain(text);
});

test("who has not played yet has no match to show", async () => {
  open(ADDRESS, { [`GET /api${ADDRESS}`]: ok(ADA), [`GET /api${ADDRESS}/matches`]: ok({ matches: [] }) });
  await userEvent.click(await screen.findByRole("button", { name: en["notebook.matches"] }));
  expect(await screen.findByText(en["notebook.matches.none"])).toBeTruthy();
});

test.each([[1, 0], [2, 1], [4, 2], [5, 3], [49, 8], [50, 9], [400, 9]])("at level %i of popularity, a player has title %i", (level, title) => {
  expect(fameOf(level)).toBe(`fame.${title}`);
});

test("without trophies nor rank, it says so", async () => {
  open(ADDRESS, { [`GET /api${ADDRESS}`]: ok({ ...ADA, rank: null, trophies: [] }) });
  expect(await screen.findByText(en["profile.unranked"])).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: en["notebook.trophies"] }));
  expect(await screen.findByText(en["profile.none"])).toBeTruthy();
});

test("an unknown player, or an address that means nothing, is not found", async () => {
  open("/players/Nobody", { "GET /api/players/Nobody": { status: 404, body: { error: "not_found" } } });
  expect(await screen.findByRole("heading", { name: en["notFound.title"] })).toBeTruthy();
  act(() => {
    history.pushState(null, "", "/players/%E0%A4%A");
    window.dispatchEvent(new Event("popstate"));
  });
  expect(await screen.findByRole("heading", { name: en["notFound.title"] })).toBeTruthy();
});

test("the ranking links real players only, and coming back shows the same page", async () => {
  const later = { ...PLAYERS, from: 51, players: PLAYERS.players.map((player) => ({ ...player, rank: player.rank + 50, you: false, nickname: player.fictional ? player.nickname : ADA.nickname })).slice(0, 2) };
  const server = open("/rankings", { [ALL]: ok(PLAYERS), [`${ALL}&from=51`]: ok(later), [`GET /api${ADDRESS}`]: ok(ADA) });
  await userEvent.click(await screen.findByRole("button", { name: en["rankings.after"] }));
  const link = await screen.findByRole("link", { name: ADA.nickname });
  expect(screen.queryByRole("link", { name: "Toto Patatras" })).toBeNull();
  await userEvent.click(link);
  expect(await screen.findByRole("heading", { level: 1, name: ADA.nickname })).toBeTruthy();
  act(() => history.back());
  expect(await screen.findByRole("link", { name: ADA.nickname })).toBeTruthy();
  expect(server.sent(`${ALL}&from=51`)).toHaveLength(2);
});

test("the way to pass and to tackle is chosen in the notebook", async () => {
  const server = open("/", { "GET /api/progress": ok(PROGRESS), "PATCH /api/player": ok({ ...ZOE.player!, passingStyle: "long" }) });
  await userEvent.click(await screen.findByRole("button", { name: "Playing style: mixed passes, normal tackles" }));
  const passing = await screen.findByRole<HTMLSelectElement>("combobox", { name: en["style.passing"] });
  expect(passing.value).toBe("mixed");
  await userEvent.selectOptions(passing, "long");
  expect(server.sent("PATCH /api/player")).toEqual([{ passingStyle: "long" }]);
  expect(passing.value).toBe("long");
  expect(screen.getByText("long, normal")).toBeTruthy();
});

test("the profile of a goalkeeper says nothing of passes and tackles", async () => {
  open(ADDRESS, { [`GET /api${ADDRESS}`]: ok({ ...ADA, position: "goalkeeper" }) });
  await screen.findByRole("heading", { level: 1, name: ADA.nickname });
  expect(screen.queryByText(en["style.label"])).toBeNull();
});

test("the notebook keeps what the player says about themselves, and a refusal leaves the window open", async () => {
  const server = open("/", { "GET /api/progress": ok(PROGRESS), "PATCH /api/player": [{ status: 400, body: { error: "message_refused" } }, ok({ ...ZOE.player!, words: "Born on the bench" })] });
  await userEvent.click(await screen.findByRole("button", { name: "Write something about you" }));
  await userEvent.type(screen.getByRole("textbox"), "Born on the bench");
  await userEvent.click(screen.getByRole("button", { name: "Write it down" }));
  expect((await screen.findByRole("alert")).textContent).toBe(en["error.message_refused"]);
  await userEvent.click(screen.getByRole("button", { name: "Write it down" }));
  expect(await screen.findByRole("button", { name: "Say something else than: Born on the bench" })).toBeTruthy();
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(server.sent("PATCH /api/player")).toEqual([{ words: "Born on the bench" }, { words: "Born on the bench" }]);
});

const TOTO: Character = {
  nickname: "Toto Patatras", position: "goalkeeper", look: LOOK, nationality: "SN", number: 1, passingStyle: "mixed", tacklingStyle: "normal", outfit: {}, club: card("mud", 8),
  talent: 70, skills: PROGRESS.skills, rank: 1, season: { played: 12, won: 7, drawn: 2, lost: 3, scored: 21, conceded: 14 },
};

test("a player of the game opens from the ranking, marked as such, without what only a person has", async () => {
  open("/rankings", { [ALL]: ok(PLAYERS), "GET /api/characters/8/0": ok(TOTO) });
  await userEvent.click(await screen.findByRole("link", { name: TOTO.nickname }));
  expect(location.pathname).toBe("/characters/8/0");
  expect(await screen.findByRole("heading", { level: 1, name: TOTO.nickname })).toBeTruthy();
  for (const text of ["Game character", "#1", "70", "Goalkeeper", "Senegal", "Goals scored", "21"]) expect(screen.getByText(text)).toBeTruthy();
  const main = within(screen.getByRole("main"));
  for (const name of [en["notebook.trophies"], en["notebook.matches"]]) expect(main.queryByRole("button", { name })).toBeNull();
  expect(main.queryByText(/Popularity/)).toBeNull();
});
