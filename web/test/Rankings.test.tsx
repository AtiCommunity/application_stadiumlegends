import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { App } from "../src/App.tsx";
import { badge } from "./helpers/clubs.ts";
import { MATCH } from "./helpers/match.ts";
import { PROGRESS } from "./helpers/progress.ts";
import { CLUB_RANKING, LEAGUE, PLAYERS } from "./helpers/rankings.ts";
import { serve, ZOE } from "./helpers/server.ts";

const scrolled = vi.fn();
beforeEach(() => {
  localStorage.clear();
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
  vi.stubGlobal("scrollTo", () => {});
  scrolled.mockClear();
  Element.prototype.scrollIntoView = function scrollIntoView() {
    scrolled(this.textContent);
    // As recent browsers do.
    return Promise.resolve() as unknown as void;
  };
});

const ok = (body: unknown) => ({ status: 200, body });
const ALL = "GET /api/rankings/players?scope=all";

function open(path: string, routes: Parameters<typeof serve>[0] = {}) {
  const server = serve({ "GET /api/me": ok(ZOE), [ALL]: ok(PLAYERS), "GET /api/rankings/clubs": ok(CLUB_RANKING), "GET /api/leagues/2/1": ok(LEAGUE), ...routes });
  history.replaceState(null, "", path);
  render(<App />);
  return server;
}

test("the ranking of the players marks the reader, in sight, and the players of the game", async () => {
  open("/");
  // The cup opens the league of the club first.
  await userEvent.click(await screen.findByRole("link", { name: "Rankings" }));
  expect(await screen.findByRole("heading", { level: 1, name: "Sunday Morning League, group 1" })).toBeTruthy();
  await userEvent.click(screen.getByRole("link", { name: "Players" }));
  const row = async (name: string) => (await screen.findByText(name, { selector: "strong" })).closest("li")!;
  const own = await row("Zoé");
  expect(within(own).getByText("You")).toBeTruthy();
  expect(scrolled).toHaveBeenCalledExactlyOnceWith(own.textContent);
  expect(within(await row("Toto Patatras")).getByText("Game character")).toBeTruthy();
  expect(within(await row("Ada")).queryByText("Game character")).toBeNull();
  expect(screen.getByText("Toto Patatras, 12 talent away")).toBeTruthy();
  expect(screen.getByText("up 3 today")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Rankings" }).getAttribute("aria-current")).toBe("page");
});

test("the next page loads, and one button comes back to the reader", async () => {
  const next = { ...PLAYERS, from: 51, players: PLAYERS.players.map((player, index) => ({ ...player, rank: 51 + index, nickname: `Later ${index}`, you: false })) };
  const server = open("/rankings", { [`${ALL}&from=51`]: ok(next) });
  await userEvent.click(await screen.findByRole("button", { name: "Next 50" }));
  expect(await screen.findByText("Later 0")).toBeTruthy();
  expect(screen.getByText("51 to 53 of 120")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: "Back to me" }));
  expect(await screen.findByText("Ada")).toBeTruthy();
  expect(server.sent(ALL)).toHaveLength(2);
});

test("the players of the game can be hidden from every ranking, and the browser remembers it", async () => {
  const real = { ...PLAYERS, total: 2, you: { ...PLAYERS.you!, rank: 1, rival: null }, players: PLAYERS.players.filter(({ fictional }) => !fictional) };
  const server = open("/rankings", {
    [`${ALL}&from=51`]: ok(PLAYERS), [`${ALL}&fictional=hidden`]: ok(real), "GET /api/rankings/clubs?fictional=hidden": ok(CLUB_RANKING),
    "GET /api/rankings/nation?fictional=hidden": ok({ ...real, nation: { country: "FR", countries: [{ code: "FR", players: 2 }] } }),
  });
  await userEvent.click(await screen.findByRole("button", { name: "Next 50" }));
  const box = () => screen.getByRole<HTMLInputElement>("checkbox", { name: "Show game characters" });
  expect(box().checked).toBe(true);
  await userEvent.click(box());
  // From the page of the reader, not the one that was open.
  expect(await screen.findByText("1 to 2 of 2")).toBeTruthy();
  expect(screen.queryByText("Toto Patatras")).toBeNull();
  await userEvent.click(screen.getByRole("link", { name: "My country" }));
  expect(await screen.findByRole("combobox")).toBeTruthy();
  await userEvent.click(screen.getByRole("link", { name: "Clubs" }));
  expect(await screen.findByText("Your club")).toBeTruthy();
  expect(box().checked).toBe(false);
  expect(server.sent("GET /api/rankings/clubs?fictional=hidden")).toHaveLength(1);
  cleanup();
  open("/rankings", { [`${ALL}&fictional=hidden`]: ok(real) });
  expect(await screen.findByText("1 to 2 of 2")).toBeTruthy();
  await userEvent.click(box());
  expect(await screen.findByText("Toto Patatras")).toBeTruthy();
});

test("each position has its own ranking, kept from one board to the next", async () => {
  const defenders = { from: 1, total: 1, you: null, players: [{ ...PLAYERS.players[2]!, rank: 1 }] };
  const server = open("/rankings", { [`${ALL}&position=defender`]: ok(defenders), "GET /api/rankings/players?scope=season&position=defender": ok(defenders) });
  const tab = async (name: string) => (await screen.findByRole("button", { name })).getAttribute("aria-pressed");
  expect(await tab("Everybody")).toBe("true");
  await userEvent.click(screen.getByRole("button", { name: "Defence" }));
  expect(await screen.findByText("1 to 1 of 1")).toBeTruthy();
  expect([await tab("Everybody"), await tab("Defence")]).toEqual(["false", "true"]);
  await userEvent.click(screen.getByRole("link", { name: "My season" }));
  await vi.waitFor(() => expect(server.sent("GET /api/rankings/players?scope=season&position=defender")).toHaveLength(1));
  await userEvent.click(screen.getByRole("link", { name: "Clubs" }));
  expect(await screen.findByText("Your club")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Defence" })).toBeNull();
});

test("a player is searched by name, and the page where they are opens", async () => {
  const far = { ...PLAYERS, from: 51, found: 52, players: PLAYERS.players.map((player, index) => ({ ...player, rank: 51 + index, nickname: `Far ${index}`, you: false })) };
  open("/rankings", { [`${ALL}&name=far`]: ok(far), [`${ALL}&name=nobody`]: ok({ ...PLAYERS, found: null }) });
  const search = async (name: string) => {
    await userEvent.type(await screen.findByRole("searchbox", { name: "Find a player" }), `${name}{Enter}`);
  };
  await userEvent.click(await screen.findByRole("button", { name: "Find a player" }));
  await search("nobody");
  expect((await screen.findByRole("alert")).textContent).toBe("Nobody here has a name like that.");
  await search("far");
  const row = (await screen.findByText("Far 1")).closest("li")!;
  expect(row.className).toBe("found");
  expect(scrolled).toHaveBeenLastCalledWith(row.textContent);
  await userEvent.click(screen.getByRole("button", { name: "Back to me" }));
  expect(await screen.findByText("Zoé", { selector: "strong" })).toBeTruthy();
});

test("a club is searched by the name it has in the language of the reader, and its table opens", async () => {
  const list = { clubs: [], gameRun: LEAGUE.places.map((place) => place.club!) };
  open("/leagues/3/1", { "GET /api/leagues/3/1": ok({ ...LEAGUE, level: 3, places: LEAGUE.places.slice(0, 2) }), "GET /api/clubs?search=KITE": ok(list), "GET /api/clubs?search=zzz": ok(list) });
  await userEvent.click(await screen.findByRole("button", { name: "Find a club" }));
  const field = await screen.findByRole("searchbox", { name: "Find a club" });
  await userEvent.type(field, "zzz{Enter}");
  expect(await screen.findByRole("alert")).toBeTruthy();
  await userEvent.clear(field);
  await userEvent.type(field, "KITE{Enter}");
  expect(await screen.findByRole("heading", { level: 1, name: "Sunday Morning League, group 1" })).toBeTruthy();
  const found = screen.getAllByRole("row").filter((row) => row.className.includes("found"));
  expect(found.map((row) => row.textContent)).toEqual([expect.stringMatching(/kite/i)]);
});

test("a guest sees the rank they would have, and is invited to sign", async () => {
  open("/rankings", { [ALL]: ok({ ...PLAYERS, you: { rank: 3, change: null, rival: null, guest: true }, players: PLAYERS.players.filter(({ you }) => !you) }) });
  expect(await screen.findByText(/#3, if you sign up/)).toBeTruthy();
  expect(within(screen.getByRole("main")).getAllByRole("link").some((link) => link.getAttribute("href") === "/sign-up")).toBe(true);
  expect(screen.queryByRole("button", { name: "Back to me" })).toBeNull();
});

test("the ranking of the season may be empty, and a server out of reach is asked again", async () => {
  open("/rankings", { "GET /api/rankings/players?scope=season": ["unreachable", ok({ from: 1, total: 0, you: null, players: [] })] });
  await userEvent.click(await screen.findByRole("link", { name: "My season" }));
  await userEvent.click(await screen.findByRole("button", { name: "Try again" }));
  expect(await screen.findByText("Nobody here yet. The first place is free.")).toBeTruthy();
});

test("the ranking of a country opens on the reader's, and another one can be chosen", async () => {
  const countries = [{ code: "FR", players: 120 }, { code: "SN", players: 1 }];
  const senegal = { from: 1, total: 1, you: null, players: [{ ...PLAYERS.players[2]!, rank: 1 }], nation: { country: "SN", countries } };
  const server = open("/rankings", { "GET /api/rankings/nation": ok({ ...PLAYERS, nation: { country: "FR", countries } }), "GET /api/rankings/nation?country=SN": ok(senegal) });
  await userEvent.click(await screen.findByRole("link", { name: "My country" }));
  const choice = await screen.findByRole<HTMLSelectElement>("combobox", { name: "Nationality" });
  expect([...choice.options].map(({ textContent }) => textContent)).toEqual(["France (120)", "Senegal (1)"]);
  expect(choice.value).toBe("FR");
  expect(screen.getByText("You")).toBeTruthy();
  await userEvent.selectOptions(choice, "SN");
  expect(await screen.findByText("1 to 1 of 1")).toBeTruthy();
  expect(screen.queryByText("You")).toBeNull();
  expect(screen.getByRole<HTMLSelectElement>("combobox").value).toBe("SN");
  expect(server.sent("GET /api/rankings/nation?country=SN")).toHaveLength(1);
});

test("without a nationality, the reader is offered to choose one", async () => {
  open("/rankings/nation", { "GET /api/rankings/nation": ok({ from: 1, total: 0, you: null, players: [], nation: { country: null, countries: [{ code: "SN", players: 1 }] } }) });
  expect((await screen.findByRole("link", { name: "Choose a country" })).getAttribute("href")).toBe("/look");
  expect(screen.queryByText("Nobody here yet. The first place is free.")).toBeNull();
});

test("the ranking of the clubs leads to the league of the reader, whose zones are written", async () => {
  open("/rankings/clubs");
  expect((await screen.findByText("Your club")).closest("li")!.textContent).toContain("34 pts");
  await userEvent.click(screen.getByRole("link", { name: "League" }));
  expect(await screen.findByRole("heading", { level: 1, name: "Sunday Morning League, group 1" })).toBeTruthy();
  expect(screen.getByText("Round 12 of 105. Final whistle on February 1.")).toBeTruthy();
  const rows = screen.getAllByRole("row").slice(1);
  expect(rows).toHaveLength(16);
  expect(rows.map((row) => (within(row).queryByText("Going up") ? "up" : within(row).queryByText("Going down") ? "down" : "-")).join(" "))
    .toBe("up up - - - - - - - - - - down down down down");
  expect(within(rows[1]!).getByText("Your club")).toBeTruthy();
  const around = within(screen.getByRole("navigation", { name: "Other leagues" }));
  expect(around.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["/leagues/1/1", "/leagues/3/1", "/leagues/2/2"]);
});

test("a league that does not exist is not found", async () => {
  open("/leagues/9/9", { "GET /api/leagues/9/9": { status: 404, body: { error: "not_found" } } });
  expect(await screen.findByRole("heading", { level: 1, name: /./ })).toBeTruthy();
  expect(screen.queryByRole("table")).toBeNull();
});

test("the home screen shows the rank, the league and the next opponent, and follows a training", async () => {
  const before = { ...PROGRESS, standing: { rank: 12, change: -2, rival: { nickname: "Ada", talent: 53, gap: 3 }, guest: false }, nextMatch: { ...PROGRESS.nextMatch, opponent: badge("mud") } };
  const training = { ...before, activity: { kind: "training", skill: "shooting", startedAt: "2027-01-04T11:54:00.000Z", endsAt: "2027-01-04T12:00:00.000Z", gains: null } };
  const after = { ...before, standing: { rank: 11, change: -1, rival: null, guest: false } };
  open("/", { "GET /api/progress": ok(training), "POST /api/progress/settle": ok(after) });
  expect((await screen.findByRole("link", { name: "#11" })).getAttribute("href")).toBe("/rankings");
  expect(screen.getByText("down 1 today")).toBeTruthy();
  expect(screen.getByRole("link", { name: "#5 in the Sunday Morning League, group 1" }).getAttribute("href")).toBe("/leagues/2/1");
  expect(within(screen.getByText("Next match").parentElement!).getByRole("timer")).toBeTruthy();
});

test("the same talent as the rival is told beside the ranking", async () => {
  open("/rankings", { [ALL]: ok({ ...PLAYERS, you: { rank: 2, change: 0, rival: { nickname: "Ada", talent: 50, gap: 0 }, guest: false } }) });
  expect(await screen.findByText("Ada, same talent but more popular")).toBeTruthy();
  expect(screen.getByText("no change today")).toBeTruthy();
});

test("the home screen tells a friendly", async () => {
  open("/", { "GET /api/progress": ok({ ...PROGRESS, nextMatch: { at: PROGRESS.nextMatch!.at, league: false, opponent: null } }) });
  expect(await screen.findByText("Friendly match")).toBeTruthy();
});

test.each([
  [{ level: 9, division: 3, round: 7 }, "Basement League, floor -9, group 3, round 7"],
  [null, "Friendly match"],
])("a match says whether it counts for the league: %o", async (league, text) => {
  open("/match/7", { "GET /api/matches/7": ok({ ...MATCH, league }) });
  expect(await screen.findByText(text)).toBeTruthy();
});
