import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import type { Club, Me } from "../../server/src/api.ts";
import { SHIRT_COLOURS } from "../../server/src/content/clubs.ts";
import { App } from "../src/App.tsx";
import { en } from "../src/i18n/en.ts";
import { card, joined, SQUIRRELS } from "./helpers/clubs.ts";
import { PROGRESS } from "./helpers/progress.ts";
import { serve, ZOE } from "./helpers/server.ts";

beforeEach(() => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
  vi.stubGlobal("scrollTo", () => {});
});

type Role = Club["people"][number]["role"];
const ok = (body: unknown) => ({ status: 200, body });
const ME: Me = { account: "permanent", email: "zoe@example.org", player: { ...ZOE.player!, club: SQUIRRELS } };
const PEOPLE: Club["people"] = [
  { id: 9, number: 9, nickname: "Zoé", position: "forward", talent: 70, role: "president", active: true },
  { id: 1, number: 1, nickname: "Ada", position: "goalkeeper", talent: 61, role: "captain", active: true },
  { id: 2, number: 2, nickname: "Bo", position: "defender", talent: 62, role: "member", active: true },
];
const NOBODY = { id: null, wished: false, strength: 2 };
const LINEUP = Array.from({ length: 11 }, (_, place) =>
  (place === 0 ? { id: 1, wished: false, strength: 12 } : place === 9 ? { id: 2, wished: true, strength: 5 } : place === 10 ? { id: 9, wished: false, strength: 14 } : NOBODY));
const ASKERS = [{ id: 30, nickname: "Dora", position: "midfielder" as const, talent: 55 }];

function desk(role: Role, { levels, formation, ...inside }: Partial<Club["inside"]> & Partial<Pick<Club, "levels" | "formation">> = {}): Club {
  const club = joined(SQUIRRELS, role);
  const people = PEOPLE.map((person) => (person.id === 9 ? { ...person, role } : person));
  return { ...club, ...levels && { levels }, ...formation && { formation }, people, inside: { ...club.inside!, lineup: LINEUP, requests: role === "member" ? null : ASKERS, ...inside } };
}

async function open(club: Club, routes: Parameters<typeof serve>[0] = {}) {
  const server = serve({ "GET /api/me": ok(ME), [`GET /api/clubs/${club.id}`]: ok(club), ...routes });
  history.replaceState(null, "", "/club");
  render(<App />);
  await screen.findByRole("heading", { level: 1, name: "Squirrel Rovers" });
  return server;
}
const region = (name: string | RegExp) => within(screen.getByRole("region", { name }));
/** Opens what is pressed on the ground, in its window. */
async function spot(name: RegExp) {
  await click(within(document.querySelector<HTMLElement>(".ground")!).getByRole("button", { name }));
  return within(screen.getByRole("dialog"));
}
/** What opens in place of the ground. */
const spotButton = (name: string) => click(within(document.querySelector<HTMLElement>(".ground")!).getByRole("button", { name }));
const click = (button: HTMLElement) => userEvent.click(button);

test.each([
  ["member", false, false, false],
  ["captain", true, true, false],
  ["president", true, true, true],
] as const)("a %s only sees what the role allows", async (role, requests, lineup, presides) => {
  await open(desk(role));
  expect(screen.queryByRole("region", { name: en["requests.title"] }) !== null).toBe(requests);
  expect(region(new RegExp(en["lineup.title"])).queryByRole("button", { name: en["lineup.edit"] }) !== null).toBe(lineup);
  expect(region(/Members/).queryAllByRole("button", { name: en["manage.open"] })).toHaveLength(presides ? 2 : 0);
  expect(screen.queryByRole("button", { name: en["edit.open"] }) !== null).toBe(presides);
  for (const name of [/^The stadium/, /^The coach/, /^The director/]) {
    const sheet = await spot(name);
    expect(sheet.queryByRole("button", { name: en["upgrade.buy"] }) !== null).toBe(presides);
    await click(sheet.getByRole("button", { name: en["popup.close"] }));
  }
  // Everyone may give.
  (await spot(/320/)).getByRole("button", { name: en["donate.submit"] });
});

test("the line-up says who plays, how well, and who is out of position", async () => {
  await open(desk("member"));
  const rows = region(new RegExp(en["lineup.title"])).getAllByRole("listitem").map((row) => row.textContent!);
  expect(rows).toHaveLength(11);
  expect(rows[0]).toContain("Ada");
  expect(rows[0]).toContain("12");
  expect(rows[0]).not.toContain(en["lineup.lost"]);
  expect(rows[1]).toContain(en["club.substitute"]);
  expect(rows[1]).toContain("Gigi Ketchup 1");
  expect(rows[9]).toContain("Bo");
  expect(rows[9]).toContain(en["lineup.lost"]);
});

const numbers = () => [...document.querySelectorAll(".field-board li")].map((row) => `${row.querySelector(".shirt")!.textContent} ${row.querySelector("strong")!.textContent}`);

test("the line-up shows the number of who plays, which follows each choice at once", async () => {
  const lineup = LINEUP.map((place, index) => (index === 1 ? { id: 2, wished: true, strength: 9 } : index === 9 ? NOBODY : place));
  await open(desk("captain"), { "PUT /api/club/lineup": ok(desk("captain", { lineup })) });
  // The members, and those who stand in for the others.
  expect(numbers()).toEqual(expect.arrayContaining(["1 Ada", "21 Gigi Ketchup 1", "2 Bo", "9 Zoé"]));
  await click(screen.getByRole("button", { name: en["lineup.edit"] }));
  await userEvent.selectOptions(screen.getByRole("combobox", { name: "Forward, place 10" }), "9");
  expect(numbers()).toContain("9 Zoé");
  expect(numbers()).not.toContain("2 Bo");
  await userEvent.selectOptions(screen.getByRole("combobox", { name: "Defender, place 2" }), "2");
  expect(numbers()).toContain("2 Bo");
  // Whom the assistant will choose is not known yet.
  expect(numbers().filter((number) => number === `? ${en["lineup.free"]}`)).toHaveLength(9);
  await click(screen.getByRole("button", { name: en["lineup.save"] }));
  await waitFor(() => expect(screen.queryAllByRole("combobox")).toHaveLength(0));
  expect(numbers()).toEqual(expect.arrayContaining(["1 Ada", "2 Bo", "9 Zoé"]));
});

test("the members list shows the substitutes after the members, apart from them", async () => {
  await open(desk("president"));
  const rows = region(/Members/).getAllByRole("listitem");
  const substitutes = rows.filter((row) => row.textContent!.includes(en["club.substitute"]));
  expect(substitutes).toHaveLength(8);
  expect(rows.indexOf(substitutes[0]!)).toBe(desk("president").people.length);
  expect(substitutes[0]!.textContent).toMatch(/^21Gigi Ketchup 1.*Talent 16$/);
  // Nobody to appoint or to exclude.
  expect(within(substitutes[0]!).getByRole("link").getAttribute("href")).toBe("/characters/50/1");
  expect(within(substitutes[0]!).queryByRole("button")).toBeNull();
  expect(document.body.textContent).toContain(en["club.extras"]);
});

test("a place is given from a list, and nobody holds two of them", async () => {
  const server = await open(desk("captain"), { "PUT /api/club/lineup": ok(desk("captain")) });
  expect(region(new RegExp(en["lineup.title"])).queryAllByRole("combobox")).toHaveLength(0);
  await click(region(new RegExp(en["lineup.title"])).getByRole("button", { name: en["lineup.edit"] }));
  const lists = region(new RegExp(en["lineup.title"])).getAllByRole<HTMLSelectElement>("combobox");
  expect(lists[0]!.value).toBe("");
  expect(lists[9]!.value).toBe("2");
  await userEvent.selectOptions(lists[1]!, "2");
  expect(lists[9]!.value).toBe("");
  await userEvent.selectOptions(lists[10]!, "9");
  await click(region(new RegExp(en["lineup.title"])).getByRole("button", { name: en["lineup.save"] }));
  expect(server.sent("PUT /api/club/lineup")).toEqual([{ formation: "4-3-3", tactic: "balanced", places: [null, 2, null, null, null, null, null, null, null, null, 9] }]);
  await waitFor(() => expect(region(new RegExp(en["lineup.title"])).queryAllByRole("combobox")).toHaveLength(0));
});

test("the formation changes with the arrows, and everyone keeps their position", async () => {
  const server = await open(desk("captain"), { "PUT /api/club/lineup": ok(desk("captain", { formation: "3-4-3" })) });
  const board = () => region(new RegExp(en["lineup.title"]));
  const press = (name: string) => click(board().getByRole("button", { name }));
  await press(en["lineup.edit"]);
  await press(en["lineup.previous"]);
  board().getByText("4-4-2");
  expect(board().getAllByRole("combobox", { name: /^Midfielder/ })).toHaveLength(4);
  await press(en["lineup.next"]);
  for (const _ of [1, 2, 3]) await press(en["lineup.next"]);
  board().getByText("5-4-1");
  await press(en["lineup.previous"]);
  board().getByText("3-4-3");
  await press(en["lineup.save"]);
  expect(server.sent("PUT /api/club/lineup")).toEqual([{ formation: "3-4-3", tactic: "balanced", places: [null, null, null, null, null, null, null, null, 2, null, null] }]);
  await waitFor(() => expect(board().queryAllByRole("combobox")).toHaveLength(0));
  board().getByText("3-4-3");
});

test("only the tactics that the coach knows can be chosen", async () => {
  const levels = { stadium: 0, coach: 12, manager: 0 };
  const server = await open(desk("captain", { levels }), { "PUT /api/club/lineup": ok(desk("captain", { levels, tactic: "attacking" })) });
  const board = () => region(new RegExp(en["lineup.title"]));
  board().getByText(/Keep the ball, at level 20/);
  await click(board().getByRole("button", { name: en["lineup.edit"] }));
  const plan = () => within(board().getByRole("group", { name: en["tactic.title"] }));
  await click(plan().getByRole("button", { name: en["tactic.next"] }));
  plan().getByText(en["tactic.defensive"]);
  board().getByText("defence +10%, attack -10%");
  await click(plan().getByRole("button", { name: en["tactic.previous"] }));
  await click(plan().getByRole("button", { name: en["tactic.previous"] }));
  plan().getByText(en["tactic.attacking"]);
  await click(board().getByRole("button", { name: en["lineup.save"] }));
  expect(server.sent("PUT /api/club/lineup")).toMatchObject([{ tactic: "attacking" }]);
  await waitFor(() => expect(board().queryByRole("group", { name: en["tactic.title"] })).toBeNull());
  board().getByText(en["tactic.attacking"]);
});

test("a donation moves coins from the player to the club", async () => {
  const server = await open(desk("member"), {
    "GET /api/progress": [ok(PROGRESS), ok({ ...PROGRESS, coins: 30 })],
    "POST /api/club/donate": ok(desk("member", { coins: 390, movements: [{ nickname: "Zoé", currency: "coins", amount: 70, reason: "donation", at: "2027-01-04T12:00:00.000Z" }] })),
  });
  const money = await spot(/320/);
  await waitFor(() => money.getByText(/You have 100/));
  money.getByText(/320/);
  const field = money.getByRole("spinbutton");
  await userEvent.clear(field);
  await userEvent.type(field, "70");
  await click(money.getByRole("button", { name: en["donate.submit"] }));
  await money.findByText(/390/);
  await money.findByText(/You have 30/);
  // A thank you, and not what giving the same amount again would need.
  await money.findByText("Thank you! Coins given: 70.");
  expect(money.queryByText(/short/)).toBeNull();
  expect(server.sent("POST /api/club/donate")).toEqual([{ coins: 70 }]);
  expect(region(en["club.log"]).getByText(/Zoé/).textContent).toContain("70");
});

test.each(["5", "101", ""])("a donation of '%s' is not sent, and the reason is given", async (coins) => {
  const server = await open(desk("member"));
  const money = await spot(/320/);
  await waitFor(() => money.getByText(/You have 100/));
  await userEvent.clear(money.getByRole("spinbutton"));
  if (coins) await userEvent.type(money.getByRole("spinbutton"), coins);
  const button = money.getByRole("button", { name: en["donate.submit"] });
  expect(button.getAttribute("aria-disabled")).toBe("true");
  await click(button);
  expect(server.sent("POST /api/club/donate")).toHaveLength(0);
  expect(document.getElementById(button.getAttribute("aria-describedby")!.split(" ").at(-1)!)!.textContent).not.toBe("");
});

test("an upgrade shows its effect and its price before it is bought", async () => {
  const server = await open(desk("president", { coins: 520 }), {
    "POST /api/club/upgrade": ok(desk("president", { coins: 20, levels: { stadium: 1, coach: 1, manager: 0 } })),
  });
  const stadium = await spot(/^The stadium/);
  stadium.getByText("0.5% → 1%");
  // 560 coins, and the club has 520.
  expect(stadium.getByRole("button", { name: en["upgrade.buy"] }).getAttribute("aria-disabled")).toBe("true");
  stadium.getByText(/40 coins short/);
  await click(stadium.getByRole("button", { name: en["popup.close"] }));
  const coach = await spot(/^The coach/);
  coach.getByText("0% → 0.5%");
  coach.getByText(/500/);
  await click(coach.getByRole("button", { name: en["upgrade.buy"] }));
  await coach.findByText("0.5% → 1%");
  expect(server.sent("POST /api/club/upgrade")).toEqual([{ upgrade: "coach" }]);
});

test("above level 50 an upgrade also costs stars, which the members give", async () => {
  const levels = { stadium: 50, coach: 75, manager: 0 };
  const inside = { coins: 9000, stars: 2, levels, prices: { stadium: 482, coach: 1010, manager: 110 } };
  const server = await open(desk("president", inside), {
    "GET /api/progress": ok({ ...PROGRESS, stars: 3 }),
    "POST /api/club/donate": ok(desk("president", { ...inside, stars: 4, movements: [{ nickname: "Zoé", currency: "stars", amount: 2, reason: "donation", at: "2027-01-04T12:00:00.000Z" }] })),
  });
  const stadium = await spot(/^The stadium/);
  stadium.getByText("And stars: 1");
  expect(stadium.getByRole("button", { name: en["upgrade.buy"] }).getAttribute("aria-disabled")).not.toBe("true");
  await click(stadium.getByRole("button", { name: en["popup.close"] }));
  const coach = await spot(/^The coach/);
  coach.getByText("Stars missing in the jar: 1");
  await click(coach.getByRole("button", { name: en["popup.close"] }));
  const jar = await spot(/Jar of stars/);
  await waitFor(() => jar.getByText("Your stars: 3."));
  await userEvent.clear(jar.getByRole("spinbutton"));
  await userEvent.type(jar.getByRole("spinbutton"), "2");
  await click(jar.getByRole("button", { name: en["donate.submit"] }));
  await jar.findByText("Stars in the club's jar: 4.");
  expect(server.sent("POST /api/club/donate")).toEqual([{ stars: 2 }]);
  expect(region(en["club.log"]).getByText(/Zoé/).textContent).toMatch(/^Jan 4, \d+:\d\d\s[AP]M Zoé gave stars: 2$/);
});

test("the last level has nothing left to buy", async () => {
  await open(desk("president", { levels: { stadium: 100, coach: 0, manager: 0 }, prices: { stadium: null, coach: 500, manager: 500 } }));
  const stadium = await spot(/^The stadium/);
  stadium.getByText("50%");
  expect(stadium.queryByRole("button", { name: en["upgrade.buy"] })).toBeNull();
});

test("a request is accepted or turned down", async () => {
  const server = await open(desk("captain", { requests: [...ASKERS, { ...ASKERS[0]!, id: 31, nickname: "Eli" }] }), {
    "POST /api/club/requests/30": ok(desk("captain", { requests: [{ ...ASKERS[0]!, id: 31, nickname: "Eli" }] })),
    "POST /api/club/requests/31": ok(desk("captain", { requests: [] })),
  });
  await click(within(screen.getByText("Dora").closest("li")!).getByRole("button", { name: en["requests.accept"] }));
  await waitFor(() => expect(screen.queryByText("Dora")).toBeNull());
  await click(within(screen.getByText("Eli").closest("li")!).getByRole("button", { name: en["requests.refuse"] }));
  await waitFor(() => expect(screen.queryByText("Eli")).toBeNull());
  expect(server.sent("POST /api/club/requests/30")).toEqual([{ accept: true }]);
  expect(server.sent("POST /api/club/requests/31")).toEqual([{ accept: false }]);
});

test("the president appoints a captain at once, but confirms an exclusion", async () => {
  const server = await open(desk("president"), {
    "POST /api/club/members/2/role": ok(desk("president")),
    "DELETE /api/club/members/2": ok(desk("president")),
  });
  const bo = () => within(region(/Members/).getByText("Bo").closest("li")!);
  await click(bo().getByRole("button", { name: en["manage.open"] }));
  await click(bo().getByRole("button", { name: en["manage.captain"] }));
  expect(server.sent("POST /api/club/members/2/role")).toEqual([{ role: "captain" }]);
  await click(await waitFor(() => bo().getByRole("button", { name: en["manage.exclude"] })));
  expect(server.sent("DELETE /api/club/members/2")).toHaveLength(0);
  await click(bo().getByRole("button", { name: en["manage.exclude.confirm"] }));
  await waitFor(() => expect(server.sent("DELETE /api/club/members/2")).toHaveLength(1));
});

test("handing over the club is confirmed too", async () => {
  const server = await open(desk("president"), { "POST /api/club/members/1/role": ok(desk("captain")) });
  const ada = within(region(/Members/).getByText("Ada").closest("li")!);
  await click(ada.getByRole("button", { name: en["manage.open"] }));
  ada.getByRole("button", { name: en["manage.member"] });
  await click(ada.getByRole("button", { name: en["manage.president"] }));
  expect(server.sent("POST /api/club/members/1/role")).toHaveLength(0);
  await click(ada.getByRole("button", { name: en["manage.president.confirm"] }));
  await waitFor(() => expect(screen.queryByRole("button", { name: en["manage.open"] })).toBeNull());
  expect(server.sent("POST /api/club/members/1/role")).toEqual([{ role: "president" }]);
});

test("what is on the ground of the club is not in the list of actions too", async () => {
  await open(desk("president"));
  const actions = region(en["club.actions"]);
  expect(actions.getAllByRole("listitem").map(({ textContent }) => textContent)).toEqual([en["clubs.others"], en["club.leave"]]);
  await click(actions.getByRole("button", { name: en["club.leave"] }));
  expect(screen.getByRole("dialog")).toBeTruthy();
});

test("the president changes the crest and the door", async () => {
  const server = await open(desk("president"), { "PATCH /api/club": ok({ ...desk("president"), open: false }) });
  // Pressed on the picture of the club.
  await click(within(document.querySelector<HTMLElement>(".ground")!).getByRole("button", { name: en["edit.open"] }));
  await click(screen.getByRole("button", { name: "Next: Symbol" }));
  await click(screen.getByRole("radio", { name: new RegExp(en["club.closed"]) }));
  await userEvent.type(screen.getByRole("textbox", { name: en["edit.words"] }), "We bite");
  await click(screen.getByRole("button", { name: en["edit.save"] }));
  await waitFor(() => expect(screen.queryByRole("button", { name: en["edit.save"] })).toBeNull());
  const [sent] = server.sent("PATCH /api/club") as { crest: { symbol: string }; open: boolean; words: string }[];
  expect(sent).toMatchObject({ open: false, words: "We bite" });
  expect(sent!.crest.symbol).not.toBe(SQUIRRELS.crest!.symbol);
});

const pattern = () => document.querySelector(".shirt-maker .character [data-pattern]")?.getAttribute("data-pattern");

test("the president changes the shirt, which everybody wears at once", async () => {
  const shirt = { pattern: "stripes", colours: 3, trim: 0 } as const;
  const server = await open(desk("president"), { "PUT /api/club/shirt": ok({ ...desk("president"), shirt }) });
  await spotButton(en["shirt.title"]);
  // Until now, the plain colours of the crest.
  expect(pattern()).toBe("plain");
  await click(screen.getByRole("button", { name: "Next: Pattern" }));
  expect(pattern()).toBe("stripes");
  await click(screen.getByRole("button", { name: "Next: Main colour" }));
  await click(screen.getByRole("button", { name: en["shirt.save"] }));
  await waitFor(() => expect(document.querySelector(".shirt-maker")).toBeNull());
  expect(server.sent("PUT /api/club/shirt")).toEqual([{ shirt: { pattern: "stripes", colours: 3, trim: SHIRT_COLOURS.length - 2 } }]);
  expect(document.querySelector(".tabs .portrait [data-pattern]")!.getAttribute("data-pattern")).toBe("stripes");
});

test("a shirt that was not saved is forgotten", async () => {
  const server = await open(desk("president"));
  await spotButton(en["shirt.title"]);
  await click(screen.getByRole("button", { name: "Next: Pattern" }));
  await click(within(document.querySelector<HTMLElement>(".shirt-maker")!).getByRole("button", { name: en["popup.close"] }));
  await spotButton(en["shirt.title"]);
  expect(pattern()).toBe("plain");
  expect(server.sent("PUT /api/club/shirt")).toEqual([]);
});

test.each([["member", [], false], ["captain", [], false], ["member", [9], true], ["president", [], true]] as const)(
  "a %s, when the president chose %j, changes the shirt: %s", async (role, tailors, allowed) => {
    await open(desk(role, { tailors: [...tailors] }));
    // On the ground, and in the list of what can be done.
    expect(screen.queryAllByRole("button", { name: en["shirt.title"] })).toHaveLength(allowed ? 1 : 0);
  });

test("the president lets a member change the shirt, and takes it back", async () => {
  const allowed = desk("president", { tailors: [2] });
  const server = await open(desk("president"), { "POST /api/club/members/2/shirt": [ok(allowed), ok(desk("president"))] });
  const bo = () => within(region(/Members/).getByText("Bo").closest("li")!);
  await click(bo().getByRole("button", { name: en["manage.open"] }));
  await click(bo().getByRole("button", { name: en["manage.shirt"] }));
  await click(await waitFor(() => bo().getByRole("button", { name: en["manage.shirt.back"] })));
  await waitFor(() => bo().getByRole("button", { name: en["manage.shirt"] }));
  expect(server.sent("POST /api/club/members/2/shirt")).toEqual([{ allowed: true }, { allowed: false }]);
});

test.each(["not_allowed", "no_club_coins", "no_club_stars", "unknown_tactic", "last_level", "request_gone", "not_a_member"] as const)("the refusal %s is explained", async (code) => {
  await open(desk("president", { coins: 5000 }), { "POST /api/club/upgrade": { status: 409, body: { error: code } } });
  await click((await spot(/^The coach/)).getByRole("button", { name: en["upgrade.buy"] }));
  expect((await screen.findByRole("alert")).textContent).toBe(en[`error.${code}`]);
});

test("in a club run by the game, one gives and a fictional president spends", async () => {
  const nap = card("nap", 50);
  serve({ "GET /api/me": ok({ ...ME, player: { ...ME.player!, club: nap } }), "GET /api/clubs/50": ok({ ...desk("member"), ...nap, you: { role: "member", hired: true } }) });
  history.replaceState(null, "", "/club");
  render(<App />);
  await screen.findByRole("img", { name: /^The coach/ });
  const coach = await spot(/^The coach/);
  coach.getByText(en["money.gameRun"]);
  await click(coach.getByRole("button", { name: en["popup.close"] }));
  (await spot(/320/)).getByRole("button", { name: en["donate.submit"] });
});

test("the home screen counts down to the next kick-off", async () => {
  serve({ "GET /api/me": ok(ME), "GET /api/progress": ok({ ...PROGRESS, nextMatch: { at: "2027-01-04T15:30:05.000Z", league: true, opponent: null } }) });
  history.replaceState(null, "", "/");
  render(<App />);
  const line = (await screen.findByText(en["notebook.next"])).parentElement!;
  expect(within(line).getByRole("timer").textContent).toMatch(/^3:30:0[345]$/);
});

test("the parts of the club are folders, and the board of the ground opens the line-up in its place", async () => {
  await open(desk("captain"));
  const folders = within(screen.getByRole("group", { name: "Squirrel Rovers" }));
  const current = () => folders.getAllByRole("button").filter((button) => button.getAttribute("aria-pressed") === "true").map((button) => button.textContent);
  expect(current()).toEqual(["Ground"]);
  // Somebody asks to join: it can be seen from the ground.
  await click(folders.getByRole("button", { name: "Members (+1)" }));
  expect(current()).toEqual(["Members (+1)"]);
  const spots = within(document.querySelector<HTMLElement>(".ground")!);
  await click(spots.getByRole("button", { name: en["lineup.title"] }));
  const shown = () => document.querySelector("main")!.dataset.page;
  expect(shown()).toBe("lineup");
  await click(region(new RegExp(en["lineup.title"])).getByRole("button", { name: en["popup.close"] }));
  expect(shown()).toBe("ground");
});

test("the ground shows the staff at the level of the club, not the player, and the header tells the next match", async () => {
  await open(desk("member", { levels: { stadium: 1, coach: 2, manager: 0 } }));
  screen.getByRole("img", { name: "The coach, level 2" });
  screen.getByRole("img", { name: "The director, level 0" });
  expect(screen.queryByRole("img", { name: "Zoé" })).toBeNull();
  // The header tells the next match. Nothing was paid yet: there is no log.
  await screen.findByText(new RegExp(en["home.kickOff"]));
  expect(screen.queryByRole("region", { name: en["club.log"] })).toBeNull();
});
