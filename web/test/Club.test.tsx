import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import type { ClubCard, Me } from "../../server/src/api.ts";
import { App } from "../src/App.tsx";
import { en } from "../src/i18n/en.ts";
import { card, joined, SQUIRRELS, visited } from "./helpers/clubs.ts";
import { OVER } from "./helpers/match.ts";
import { PROGRESS } from "./helpers/progress.ts";
import { serve, ZOE } from "./helpers/server.ts";

beforeEach(() => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
  vi.stubGlobal("scrollTo", () => {});
});

const ok = (body: unknown) => ({ status: 200, body });
const refused = (error: string) => ({ status: 409, body: { error } });
/** Zoé with a contract, in this club. */
const signed = (club: ClubCard = card("nap")): Me => ({ account: "permanent", email: "zoe@example.org", player: { ...ZOE.player!, club } });
const NAP = visited(card("nap"), { you: { role: "member", hired: true }, people: [] });

async function open(path: string, routes: Parameters<typeof serve>[0], me: Me = signed()) {
  const server = serve({ "GET /api/me": ok(me), ...routes });
  history.replaceState(null, "", path);
  render(<App />);
  await screen.findByRole("heading", { level: 1 });
  return server;
}
const press = async (name: string) => userEvent.click(await screen.findByRole("button", { name }));
const title = (name: string) => screen.findByRole("heading", { level: 1, name });

test("one's club is a tab, the settings are next to the language", async () => {
  await open("/", { "GET /api/clubs/1": ok(NAP) });
  await userEvent.click(within(screen.getByRole("navigation")).getByRole("link", { name: "Club" }));
  await title(en["club.nap"]);
  screen.getByText(en["club.nap.line"]);
  screen.getByText(en["clubs.gameRun"]);
  screen.getByText(en["club.hired"]);
  expect(within(screen.getByRole("navigation")).getByRole("link", { name: "Club" }).getAttribute("aria-current")).toBe("page");
  expect(within(screen.getByRole("navigation")).queryByRole("link", { name: "Settings" })).toBeNull();
  await userEvent.click(within(screen.getAllByRole("banner")[0]!).getByRole("link", { name: "Settings" }));
  await title("Settings");
});

test("a club shows its crest, its members, their roles and who is away", async () => {
  await open("/clubs/50", { "GET /api/clubs/50": ok(visited(SQUIRRELS)) });
  await title("Squirrel Rovers");
  expect(document.querySelector("main .crest")).toBeTruthy();
  const rows = within(screen.getByRole("region", { name: /Members/ })).getAllByRole("listitem").map((row) => row.textContent);
  expect(rows).toHaveLength(4);
  expect(rows[0]).toContain("Ada");
  expect(rows[0]).toContain(en["role.president"]);
  expect(rows[0]).toContain("61");
  expect(rows[1]).toContain(en["role.captain"]);
  expect(rows[2]).toContain(en["club.away"]);
  expect(rows[2]).toMatch(/^3Cy/);
  expect(rows[3]).toBe("15 places left");
  screen.getByRole("heading", { name: "Members (3 / 18)" });
});

test("a visitor looks at the line-up, the staff and the last matches, and changes nothing", async () => {
  const substitutes = [{ place: 0, number: 20, name: "Gigi Ketchup", position: "goalkeeper" as const, talent: 16 }];
  await open("/clubs/50", { "GET /api/clubs/50": ok(visited(SQUIRRELS, { substitutes, eleven: [null, 1, 2, ...Array.from({ length: 8 }, () => null)] })) });
  expect((await screen.findByRole("link", { name: "Gigi Ketchup" })).getAttribute("href")).toBe("/characters/50/0");
  await title("Squirrel Rovers");
  const results = within(screen.getByRole("region", { name: en["club.results"] }));
  expect(results.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["/match/71", "/match/70"]);
  expect(results.getAllByRole("link")[1]!.textContent).toMatch(/^L.*Away0 - 3/);
  const ground = within(document.querySelector<HTMLElement>(".ground")!);
  await userEvent.click(ground.getByRole("button", { name: /^The stadium/ }));
  const sheet = within(screen.getByRole("dialog"));
  sheet.getByText("Level 1 / 100");
  expect(sheet.queryByRole("button", { name: en["upgrade.buy"] })).toBeNull();
  await userEvent.click(sheet.getByRole("button", { name: en["popup.close"] }));
  await userEvent.click(ground.getByRole("button", { name: en["lineup.title"] }));
  const board = within(screen.getByRole("region", { name: /^Line-up/ }));
  expect(board.getAllByRole("listitem").filter((place) => /Ada|Bo|Gigi/.test(place.textContent!))).toHaveLength(3);
  expect(board.queryByText(/Strength/)).toBeNull();
  expect(board.queryByText(en["tactic.title"])).toBeNull();
  expect(board.queryByRole("button", { name: en["lineup.edit"] })).toBeNull();
});

test("joining an open club makes it one's own", async () => {
  const server = await open("/clubs/50", { "GET /api/clubs/50": ok(visited(SQUIRRELS)), "POST /api/clubs/50/join": ok(joined(SQUIRRELS)) });
  await press(en["club.join"]);
  await screen.findByRole("button", { name: en["club.leave"] });
  expect(server.sent("POST /api/clubs/50/join")).toHaveLength(1);
  await userEvent.click(within(screen.getByRole("navigation")).getByRole("link", { name: "Player" }));
  await screen.findByText("Squirrel Rovers");
});

test("a closed club is asked, and the request can be taken back", async () => {
  const closed = { ...SQUIRRELS, open: false };
  await open("/clubs/50", {
    "GET /api/clubs/50": ok(visited(closed)),
    "POST /api/clubs/50/join": ok(visited(closed, { asked: true })),
    "DELETE /api/clubs/50/request": ok(visited(closed)),
  });
  await press(en["club.ask"]);
  await screen.findByText(en["club.asked"]);
  await press(en["club.withdraw"]);
  await screen.findByRole("button", { name: en["club.ask"] });
});

test("a guest is invited to sign instead of joining players", async () => {
  await open("/clubs/50", { "GET /api/clubs/50": ok(visited(SQUIRRELS)) }, ZOE);
  await screen.findByText(en["error.guest"]);
  expect(screen.queryByRole("button", { name: en["club.join"] })).toBeNull();
  expect(screen.getByRole("link", { name: en["invite.accept"] }).getAttribute("href")).toBe("/sign-up");
});

test("a guest may choose a club run by the game", async () => {
  await open("/clubs/4", { "GET /api/clubs/4": ok(visited(card("mud", 4))) }, ZOE);
  await screen.findByRole("button", { name: en["club.join"] });
});

test("a full club says so, whoever runs it", async () => {
  await open("/clubs/4", { "GET /api/clubs/4": ok(visited({ ...card("mud", 4), members: 11 })) });
  await screen.findByText(en["error.club_full"]);
  expect(screen.queryByRole("button", { name: en["club.join"] })).toBeNull();
});

test("after leaving a club, the next one waits and says until when", async () => {
  await open("/clubs/50", { "GET /api/clubs/50": ok(visited(SQUIRRELS, { waitUntil: "2027-01-05T12:00:00.000Z" })) });
  await screen.findByText(/free to choose again on/);
  expect(screen.queryByRole("button", { name: en["club.join"] })).toBeNull();
});

test.each(["in_club", "too_soon", "club_full", "guest"] as const)("the refusal %s is explained, and the club is read again", async (code) => {
  const server = await open("/clubs/50", { "GET /api/clubs/50": ok(visited(SQUIRRELS)), "POST /api/clubs/50/join": refused(code) });
  await press(en["club.join"]);
  expect((await screen.findByRole("alert")).textContent).toBe(en[`error.${code}`]);
  await waitFor(() => expect(server.sent("GET /api/clubs/50")).toHaveLength(2));
});

test("leaving asks first and says what it costs, then shows that there is no club any more", async () => {
  const server = await open("/club", {
    "GET /api/clubs/50": ok(joined(SQUIRRELS)),
    "POST /api/club/leave": { status: 204, body: undefined },
  }, signed(SQUIRRELS));
  await press(en["club.leave"]);
  const box = screen.getByRole("dialog", { name: en["club.leave.title"] });
  expect(box.textContent).toContain("24 hours");
  expect(server.sent("POST /api/club/leave")).toHaveLength(0);
  await userEvent.click(within(box).getByRole("button", { name: en["club.leave.confirm"] }));
  await title(en["free.title"]);
  expect(screen.getByRole("link", { name: en["free.find"] }).getAttribute("href")).toBe("/clubs");
  expect(screen.getByRole("link", { name: en["found.title"] }).getAttribute("href")).toBe("/clubs/new");
});

test("the club that hired the player can be left too, and nothing makes them wait", async () => {
  await open("/club", { "GET /api/clubs/1": ok(NAP) });
  await press(en["club.leave"]);
  expect(screen.getByRole("dialog").textContent).not.toContain("24 hours");
});

/** Zoé without a club. */
const FREE: Me = { account: "permanent", email: "zoe@example.org", player: { ...ZOE.player!, club: null, number: null } };
const ALONE = { "GET /api/progress": ok({ ...PROGRESS, nextMatch: null, league: null }) };

test("without a club, the notebook says so and tells no next match", async () => {
  await open("/", ALONE, FREE);
  expect(screen.getByRole("link", { name: en["club.none"] }).getAttribute("href")).toBe("/club");
  expect(screen.queryByText(en["notebook.next"])).toBeNull();
});

test("without a club, another one can be joined but not met", async () => {
  await open("/clubs/50", { ...ALONE, "GET /api/clubs/50": ok(visited(SQUIRRELS)) }, FREE);
  await screen.findByRole("button", { name: en["club.join"] });
  expect(screen.queryByRole("button", { name: en["friendly.price"] })).toBeNull();
});

test("someone excluded meanwhile sees their new club", async () => {
  await open("/club", {
    "GET /api/me": [ok(signed(SQUIRRELS)), ok(signed(card("mud", 4)))],
    "GET /api/clubs/50": ok(visited(SQUIRRELS)),
    "GET /api/clubs/4": ok(visited(card("mud", 4), { you: { role: "member", hired: true } })),
  });
  await title(en["club.mud"]);
});

test("a club that left the game is not found", async () => {
  await open("/clubs/77", { "GET /api/clubs/77": { status: 404, body: { error: "not_found" } } });
  await title(en["notFound.title"]);
});

test("without the server, a club can be asked again", async () => {
  await open("/clubs/50", { "GET /api/clubs/50": ["unreachable", ok(visited(SQUIRRELS))] });
  await press(en["error.retry"]);
  await title("Squirrel Rovers");
});

const LIST = { clubs: [SQUIRRELS], gameRun: [card("nap"), card("mud", 4), { ...card("snail", 5), members: 11 }] };

test("the clubs of players come first, those of the game are marked", async () => {
  await open("/clubs", { "GET /api/clubs": ok(LIST) });
  const row = (await screen.findByRole("link", { name: /Squirrel Rovers/ }));
  expect(row.getAttribute("href")).toBe("/clubs/50");
  expect(row.textContent).toContain("3 / 18");
  const game = screen.getByRole("region", { name: en["clubs.game"] });
  expect(within(game).getByRole("link", { name: new RegExp(en["club.snail"]) }).textContent).toContain("11 / 11");
});

test("the search finds by part of a name, accents or not", async () => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["fr-FR"]);
  await open("/clubs", {
    "GET /api/clubs": ok({ ...LIST, gameRun: [card("excuse"), card("mud", 4)] }),
    "GET /api/clubs?search=ACADEM%20": ok({ clubs: [], gameRun: [card("excuse"), card("mud", 4)] }),
  });
  await userEvent.type(await screen.findByRole("searchbox"), "ACADEM ");
  await press("Chercher");
  await waitFor(() => expect(screen.queryByText("Gadoue Athletic Club")).toBeNull());
  screen.getByText("Académie des Excuses");
  expect(screen.queryByText("Squirrel Rovers")).toBeNull();
});

test("nothing found is said", async () => {
  await open("/clubs", { "GET /api/clubs": ok(LIST), "GET /api/clubs?search=zzz": ok({ ...LIST, clubs: [] }) });
  await userEvent.type(await screen.findByRole("searchbox"), "zzz{Enter}");
  await screen.findByText(en["clubs.none"]);
});

test("founding a club leads to it", async () => {
  const server = await open("/clubs/new", {
    "POST /api/clubs": { status: 201, body: joined(SQUIRRELS, "president") },
    "GET /api/clubs/50": ok(joined(SQUIRRELS, "president")),
  });
  await userEvent.type(screen.getByRole("textbox", { name: en["found.name"] }), "Squirrel Rovers");
  await userEvent.click(screen.getByRole("button", { name: "Next: Shape" }));
  await userEvent.click(screen.getByRole("radio", { name: new RegExp(en["club.closed"]) }));
  await press(en["found.submit"]);
  await title("Squirrel Rovers");
  expect(location.pathname).toBe("/club");
  const [sent] = server.sent("POST /api/clubs") as { name: string; open: boolean; crest: object }[];
  expect(sent).toMatchObject({ name: "Squirrel Rovers", open: false });
  // It may have cost coins.
  expect(server.sent("GET /api/progress").length).toBeGreaterThan(1);
});

test.each(["club_name_length", "club_name_characters", "club_name_refused", "club_name_taken", "no_coins", "in_club", "too_soon"] as const)(
  "founding refused with %s is explained", async (code) => {
    await open("/clubs/new", { "POST /api/clubs": refused(code) });
    await press(en["found.submit"]);
    expect((await screen.findByRole("alert")).textContent).toBe(en[`error.${code}`]);
  },
);

test("a guest signs before founding a club", async () => {
  await open("/clubs/new", {}, ZOE);
  await screen.findByText(en["error.guest"]);
  expect(screen.queryByRole("textbox")).toBeNull();
});

test("another club is met at once for a star, and the match opens", async () => {
  const server = await open("/clubs/50", {
    "GET /api/clubs/50": ok(visited(SQUIRRELS)),
    "GET /api/progress": ok({ ...PROGRESS, stars: 1 }),
    "POST /api/clubs/50/friendly": [refused("friendly_done"), ok({ match: 7 })],
    "GET /api/matches/7": ok(OVER),
  });
  await press(en["friendly.price"]);
  await screen.findByText(en["error.friendly_done"]);
  await press(en["friendly.price"]);
  await waitFor(() => expect(location.pathname).toBe("/match/7"));
  expect(server.sent("POST /api/clubs/50/friendly")).toHaveLength(2);
});

test("without a star, the friendly is out of reach", async () => {
  await open("/clubs/50", { "GET /api/clubs/50": ok(visited(SQUIRRELS)), "GET /api/progress": ok({ ...PROGRESS, stars: 0 }) });
  expect((await screen.findByRole("button", { name: en["friendly.price"] })).getAttribute("aria-disabled")).toBe("true");
});
