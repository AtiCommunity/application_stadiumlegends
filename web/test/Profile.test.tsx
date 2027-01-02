import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import type { Profile } from "../../server/src/api.ts";
import { App } from "../src/App.tsx";
import { en } from "../src/i18n/en.ts";
import { card } from "./helpers/clubs.ts";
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
  const lines = within(screen.getByRole("region", { name: en["profile.trophies"] })).getAllByRole("listitem").map((line) => line.textContent);
  expect(lines).toEqual([expect.stringMatching(/No\. 2 .*Season 3/), expect.stringMatching(/up one league.*Season 1/)]);
});

test.each([
  ["goalkeeper", ["Saves31", "Clean sheets6"]],
  ["defender", ["Attacks stopped17", "Clean sheets6"]],
  ["midfielder", ["Goals2", "Shots9"]],
  ["forward", ["Goals2", "Shots9"]],
] as const)("the record of a %s has the figures of their position", async (position, figures) => {
  open(ADDRESS, { [`GET /api${ADDRESS}`]: ok({ ...ADA, position }) });
  const career = await screen.findByRole("region", { name: en["career.title"] });
  expect([...career.querySelectorAll("dl > div")].map((figure) => figure.textContent)).toEqual(["Played12", "Won5", "Drawn3", "Lost4", ...figures]);
});

test("the notebook of the player sums up their matches, and leads to their profile", async () => {
  open("/", { "GET /api/players/Zo%C3%A9": ok({ ...ADA, nickname: "Zoé" }) });
  await userEvent.click(await screen.findByRole("link", { name: "5 won, 3 drawn, 4 lost" }));
  expect(await screen.findByRole("region", { name: en["career.title"] })).toBeTruthy();
});

test("without trophies nor rank, it says so", async () => {
  open(ADDRESS, { [`GET /api${ADDRESS}`]: ok({ ...ADA, rank: null, trophies: [] }) });
  expect(await screen.findByText(en["profile.none"])).toBeTruthy();
  expect(screen.getByText(en["profile.unranked"])).toBeTruthy();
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
