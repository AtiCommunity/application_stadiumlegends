import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import type { Profile } from "../../server/src/api.ts";
import { App } from "../src/App.tsx";
import { en } from "../src/i18n/en.ts";
import { card, joined, SQUIRRELS, visited } from "./helpers/clubs.ts";
import { PROGRESS, RECORD } from "./helpers/progress.ts";
import { LOOK, serve, ZOE } from "./helpers/server.ts";

beforeEach(() => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
  vi.stubGlobal("scrollTo", () => {});
});

const ok = (body: unknown) => ({ status: 200, body });
const profile = (nickname: string): Profile =>
  ({ nickname, position: "defender", look: LOOK, nationality: "FR", number: 9, passingStyle: "mixed", tacklingStyle: "normal", outfit: {}, club: card("nap"), skills: PROGRESS.skills, talent: 50, rank: 2, level: 1, record: RECORD, trophies: [] });
const SENT = "POST /api/reports";

async function open(path: string, routes: Parameters<typeof serve>[0]) {
  const server = serve({ "GET /api/me": ok(ZOE), [SENT]: { status: 204 }, ...routes });
  history.replaceState(null, "", path);
  render(<App />);
  await screen.findByRole("heading", { level: 1 });
  return server;
}
const press = async (name: string) => userEvent.click(await screen.findByRole("button", { name }));

test("a nickname is reported for one of three reasons, then the game says thank you", async () => {
  const server = await open("/players/Ada", { "GET /api/players/Ada": ok(profile("Ada")) });
  await press(en["report.player"]);
  const group = screen.getByRole("group", { name: en["report.title"] });
  expect(document.activeElement).toBe(group);
  expect(within(group).getAllByRole("button").map((button) => button.textContent))
    .toEqual([en["report.offensive"], en["report.real"], en["report.pretends"], en["confirmation.cancel"]]);
  await press(en["report.pretends"]);
  expect((await screen.findByRole("status")).textContent).toBe(en["report.thanks"]);
  expect(server.sent(SENT)).toEqual([{ kind: "player", name: "Ada", reason: "pretends" }]);
  expect(screen.queryByRole("button", { name: en["report.player"] })).toBeNull();
});

test("a club run by players is reported by its number", async () => {
  const server = await open("/clubs/50", { "GET /api/clubs/50": ok(visited(SQUIRRELS)) });
  await press(en["report.club"]);
  await press(en["report.real"]);
  await screen.findByRole("status");
  expect(server.sent(SENT)).toEqual([{ kind: "club", id: 50, reason: "real" }]);
});

test("a refusal is explained, and giving up sends nothing", async () => {
  const server = await open("/players/Ada", { "GET /api/players/Ada": ok(profile("Ada")), [SENT]: { status: 409, body: { error: "too_many_reports" } } });
  await press(en["report.player"]);
  await press(en["confirmation.cancel"]);
  expect(screen.queryByRole("group", { name: en["report.title"] })).toBeNull();
  expect(server.sent(SENT)).toEqual([]);
  await press(en["report.player"]);
  await press(en["report.offensive"]);
  expect((await screen.findByRole("alert")).textContent).toBe(en["error.too_many_reports"]);
});

test.each([
  ["oneself", "/players/Zo%C3%A9", { "GET /api/players/Zo%C3%A9": ok(profile("Zoé")) }],
  ["one's own club", "/clubs/50", { "GET /api/clubs/50": ok(joined(SQUIRRELS)) }],
  ["a club run by the game", "/clubs/2", { "GET /api/clubs/2": ok(visited(card("mud", 2))) }],
])("there is nothing to report about %s", async (_, path, routes) => {
  await open(path, routes);
  for (const name of [en["report.player"], en["report.club"]]) expect(screen.queryByRole("button", { name })).toBeNull();
});
