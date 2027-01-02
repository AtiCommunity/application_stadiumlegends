import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Match, Progress } from "../../server/src/api.ts";
import { COLOURS } from "../../server/src/content/clubs.ts";
import { App } from "../src/App.tsx";
import { SKIN_TONES } from "../src/character/palette.ts";
import { en } from "../src/i18n/en.ts";
import { GOAL, MATCH, OVER } from "./helpers/match.ts";
import { PROGRESS } from "./helpers/progress.ts";
import { serve, VISITOR, ZOE } from "./helpers/server.ts";

const SECOND = 1000;
/** In seconds: the longest passage, and from the start of a moment to its result. */
const PASSAGE = 3;
const DUEL = 1.5;
const LATEST = "GET /api/matches/latest";

beforeEach(() => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
  vi.useFakeTimers();
  // This phone is an hour late.
  vi.setSystemTime("2027-01-04T11:00:10Z");
});

afterEach(() => {
  vi.useRealTimers();
});

const ok = (body: Match | Progress | null) => ({ status: 200, body });
const settle = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));
/** Lets passages follow one another: each one starts its timers once it is drawn. */
const watch = async (seconds: number) => {
  for (let tick = 0; tick < seconds * 4; tick++) await settle(SECOND / 4);
};
const playing = (settled: boolean): Progress => ({ ...PROGRESS, now: MATCH.now, match: { id: 7, endsAt: MATCH.endsAt, settled } });

async function open(path: string, routes: Parameters<typeof serve>[0]) {
  const server = serve({ "GET /api/me": { status: 200, body: ZOE }, "GET /api/progress": ok(playing(true)), ...routes });
  history.replaceState(null, "", path);
  render(<App />);
  await settle();
  return server;
}

const lines = () => within(screen.getByRole("list", { name: "Commentary" })).getAllByRole("listitem");
const score = () => screen.getByLabelText(/^Score/).textContent;
const SAVE = "Away 9 shoots straight at Home 0, who says thank you.";
const SCORED = "Zoé slips. The ball doesn't. Goal!";

test("a new player is hired, then taken to the match that has just started", async () => {
  const server = serve({
    "GET /api/me": { status: 200, body: VISITOR }, "POST /api/player": { status: 201, body: ZOE.player },
    "GET /api/progress": ok(playing(false)), [LATEST]: ok(MATCH),
  });
  history.replaceState(null, "", "/");
  render(<App />);
  await settle();
  fireEvent.change(screen.getByLabelText("Nickname"), { target: { value: "Zoé" } });
  fireEvent.click(screen.getByRole("button", { name: "Walk onto the pitch" }));
  await settle();
  expect(location.pathname).toBe("/hired");
  expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Zoé");
  expect(document.body.textContent).toContain("Sunday Nap Albion");
  expect(document.body.textContent).toContain(en["club.nap.line"]);
  fireEvent.click(screen.getByRole("link", { name: "Run onto the pitch" }));
  await settle();
  expect(location.pathname).toBe("/match/latest");
  expect(server.sent(LATEST)).toHaveLength(1);
  expect(screen.getByText(SAVE, { selector: "li *" })).toBeTruthy();
});

test("a moment appears by itself at its time, the score with it, and is announced once", async () => {
  const server = await open("/match/7", { "GET /api/matches/7": [ok(MATCH), ok(GOAL)] });
  expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(/Sunday Nap Albion.*Mudbath Borough/);
  expect(score()).toBe("0 - 0");
  expect(lines()).toHaveLength(2);
  // What was already there on arrival is read on demand, not announced.
  expect(screen.getByRole("status", { name: "Live" }).textContent).toBe("");
  await watch(9.75);
  expect(server.sent("GET /api/matches/7")).toHaveLength(1);
  await watch(1);
  expect(server.sent("GET /api/matches/7")).toHaveLength(2);
  const stage = document.querySelector(".match-stage")!;
  // First comes the duel, whose end is still a secret.
  expect(stage.querySelector(".stage-name.left")!.textContent).toBe("27 Zoé");
  expect(stage.querySelector(".stage-name.right")!.textContent).toBe("1 Away 0");
  expect(stage.textContent).not.toContain(en["match.shout.goal"]);
  expect(score()).toBe("0 - 0");
  expect(lines()).toHaveLength(2);
  await watch(DUEL);
  expect(stage.textContent).toContain(en["match.shout.goal"]);
  expect(score()).toBe("1 - 0");
  // The latest line comes first. A goal shows the score it leads to.
  expect(lines()[0]!.textContent).toBe(`30' 1 - 0 ${SCORED}`);
  expect(screen.getByRole("status", { name: "Live" }).textContent).toBe(`30' ${SCORED} 1 - 0`);
  // Zoé's own moment stands out.
  expect(lines()[0]!.className).toContain("yours");
  expect(lines()[1]!.className).not.toContain("yours");
});

test("back on the page after the phone slept, the match catches up at once", async () => {
  const server = await open("/match/7", { "GET /api/matches/7": [ok(MATCH), ok(OVER)] });
  vi.setSystemTime("2027-01-04T11:30:00Z");
  document.dispatchEvent(new Event("visibilitychange"));
  await settle();
  expect(server.sent("GET /api/matches/7")).toHaveLength(2);
  expect(screen.getByText("Full time")).toBeTruthy();
});

test("a lost connection is retried, and what is on screen stays", async () => {
  await open("/match/7", { "GET /api/matches/7": [ok(MATCH), "unreachable", ok(GOAL)] });
  await watch(11);
  expect(lines()).toHaveLength(2);
  // Meanwhile the ball went elsewhere.
  await watch(10 + 2 * PASSAGE + DUEL);
  expect(score()).toBe("1 - 0");
});

test("between two moments the ball goes from one player to another, until the final whistle", async () => {
  await open("/match/7", { "GET /api/matches/7": [ok({ ...MATCH, nextAt: MATCH.endsAt, next: null }), ok({ ...OVER, moments: MATCH.moments, score: [0, 0] })] });
  const seen = new Set<string>();
  for (let second = 0; second < 40; second++) {
    seen.add(document.querySelector<HTMLElement>(".match-stage .carrier")!.dataset.who!);
    await watch(1);
  }
  expect(seen.size).toBeGreaterThan(5);
  expect(lines()).toHaveLength(2);
  // The last passage goes to its end.
  await watch(11 + PASSAGE);
  expect(document.querySelector(".match-stage")).toBeNull();
});

test("a real player has their own face in the scene, and the shirt of the club", async () => {
  const drawn = { look: { ...ZOE.player!.look, skin: 5 } };
  const home = { ...MATCH.home, players: MATCH.home.players.map((one) => (one.name === "Zoé" ? { ...one, drawn } : one)) };
  await open("/match/7", { "GET /api/matches/7": [ok({ ...MATCH, home }), ok({ ...GOAL, home })] });
  await watch(10.25);
  const ball = document.querySelector(".stage-ball");
  while (document.querySelector(".stage-ball") === ball) await watch(0.25);
  const carrier = document.querySelector(".match-stage .carrier")!;
  expect(document.querySelector(".stage-name.left")!.textContent).toBe("27 Zoé");
  expect(carrier.querySelector("linearGradient[id$=skin] stop")!.getAttribute("stop-color")).toBe(SKIN_TONES[5]!.light);
  expect(carrier.querySelector("linearGradient[id$=shirt] stop")!.getAttribute("stop-color")).toBe(COLOURS[home.club.crest!.colours]![0]);
});

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));

test("a finished match can be watched again, until its result comes back", async () => {
  const server = await open("/match/7", { "GET /api/matches/7": ok(OVER) });
  press("Watch the match again");
  expect(screen.getByText("Replay")).toBeTruthy();
  expect(score()).toBe("0 - 0");
  expect(lines()).toHaveLength(1);
  expect(screen.queryByRole("region", { name: "Your match" })).toBeNull();
  // Four made-up passages of two seconds or a little more, then the save.
  await watch(11.5);
  expect(lines()).toHaveLength(2);
  expect(score()).toBe("0 - 0");
  await watch(12.5);
  expect(score()).toBe("1 - 0");
  await watch(12.5);
  expect(screen.getByText("Full time")).toBeTruthy();
  expect(document.querySelector(".match-stage")).toBeNull();
  expect(server.sent("GET /api/matches/7")).toHaveLength(1);
});

test("a replay can be stopped, sped up, started again and skipped", async () => {
  await open("/match/7", { "GET /api/matches/7": ok(OVER) });
  press("Watch the match again");
  await watch(8);
  press("Pause");
  await watch(30);
  expect(lines()).toHaveLength(1);
  press("Resume");
  press("Speed: ×1");
  expect(screen.getByRole("button", { name: "Speed: ×2" })).toBeTruthy();
  // A few seconds were left.
  await watch(2);
  expect(lines()).toHaveLength(2);
  press("Start again from kick-off");
  expect(lines()).toHaveLength(1);
  press("Skip to the result");
  expect(score()).toBe("1 - 0");
  expect(screen.getByRole("region", { name: "Your match" })).toBeTruthy();
});

test("a replay shows the foul before its free kick, and whistles once", async () => {
  const kick = { ...OVER, moments: OVER.moments.map((moment) => (moment.action === "block" ? moment : { ...moment, foul: { by: 3, line: 0 } })) };
  await open("/match/7", { "GET /api/matches/7": ok(kick) });
  press("Watch the match again");
  const seen: string[] = [];
  for (let second = 0; second < 50; second++) {
    const stage = document.querySelector(".match-stage");
    if (!stage) break;
    const shot = `${stage.classList.contains("foul") ? "foul" : stage.classList.contains("freeKick") ? "freeKick" : "play"}${stage.querySelector(".stage-foul") ? " whistled" : ""}`;
    if (shot !== seen.at(-1)) seen.push(shot);
    await watch(0.5);
  }
  expect(seen.slice(0, 3)).toEqual(["play", "foul whistled", "freeKick"]);
});

test("a live match waits during a break, then tells what was missed before it goes on live", async () => {
  await open("/match/7", { "GET /api/matches/7": [ok(MATCH), ok(GOAL)] });
  press("Pause");
  await watch(15);
  expect(score()).toBe("0 - 0");
  press("Resume");
  await watch(12);
  expect(score()).toBe("1 - 0");
  await watch(4);
  expect(screen.getByText("Live", { selector: ".badge *" })).toBeTruthy();
});

test("a live match has the same four buttons as a replay from the start, without anything to skip to", async () => {
  await open("/match/7", { "GET /api/matches/7": [ok(MATCH), ok(GOAL)] });
  const buttons = () => within(screen.getByRole("group", { name: "Watch the match" })).getAllByRole("button");
  expect(buttons()).toHaveLength(4);
  const skip = buttons()[3]!;
  expect(skip.getAttribute("aria-disabled")).toBe("true");
  fireEvent.click(skip);
  expect(screen.getByText("Live", { selector: ".badge *" })).toBeTruthy();
  // The speed is kept for what is watched behind the real match.
  press("Speed of replays: ×1");
  press("Start again from kick-off");
  expect(screen.getByRole("button", { name: "Speed: ×2" })).toBeTruthy();
  expect(buttons()).toHaveLength(4);
  expect(skip.getAttribute("aria-disabled")).toBeNull();
  press("Back to live");
  expect(screen.getByText("Live", { selector: ".badge *" })).toBeTruthy();
});

test("the final whistle during a break waits too, and whoever is in a hurry goes back to live", async () => {
  await open("/match/7", { "GET /api/matches/7": [ok(MATCH), ok({ ...GOAL, nextAt: new Date(Date.parse(GOAL.now) + 3000).toISOString() }), ok(OVER)] });
  press("Pause");
  await watch(11);
  expect(screen.getByRole("button", { name: "Back to live" })).toBeTruthy();
  await watch(4);
  expect(screen.queryByText("Full time")).toBeNull();
  press("Skip to the result");
  expect(screen.getByText("Full time")).toBeTruthy();
  expect(score()).toBe("1 - 0");
});

test("the players who attack next are known in time: they have the ball when the news come", async () => {
  await open("/match/7", { "GET /api/matches/7": [ok(MATCH), ok(GOAL)] });
  const stage = document.querySelector(".match-stage")!;
  const zoe = () => [...stage.querySelectorAll<HTMLElement>(".fighter")].find(({ dataset }) => dataset.who === "home 8");
  let [before, waited] = [zoe(), 0];
  for (; !stage.className.includes("goal"); waited += 0.25) {
    before = zoe();
    await watch(0.25);
  }
  // At the time of the news, and the same Zoé as in the scene before.
  expect(waited).toBeGreaterThan(9.5);
  expect(waited).toBeLessThan(12);
  expect(before).toBeTruthy();
  expect(stage.querySelector(".fighter.carrier")).toBe(before);
});

test("the final whistle lets the last moment finish", async () => {
  const soon = { ...GOAL, nextAt: new Date(Date.parse(GOAL.now) + 500).toISOString() };
  const server = await open("/match/7", { "GET /api/matches/7": [ok(MATCH), ok(soon), ok(OVER)] });
  await watch(11.5);
  expect(server.sent("GET /api/matches/7")).toHaveLength(3);
  expect(score()).toBe("0 - 0");
  for (let tick = 0; score() === "0 - 0" && tick < (PASSAGE + DUEL) * 4; tick++) await watch(0.25);
  expect(score()).toBe("1 - 0");
  expect(document.querySelector(".match-stage.goal")).toBeTruthy();
  await watch(PASSAGE);
  expect(screen.getByText("Full time")).toBeTruthy();
});

test("whoever won the ball leaves the scene when a moment begins with somebody else", async () => {
  await open("/match/7", { "GET /api/matches/7": ok(OVER) });
  press("Watch the match again");
  let left = 0;
  for (let tick = 0; tick < 200; tick++) {
    const before = document.querySelector(".match-stage");
    const winner = before?.matches(".lost, .block") && before.querySelector(".fighter.rival");
    await watch(0.25);
    const after = document.querySelector(".match-stage");
    if (!winner || !after || after.matches(".lost, .block") && after.contains(winner) && winner.matches(".rival")) continue;
    // The same element goes on: as the carrier, or on its way out.
    expect(after.contains(winner)).toBe(true);
    expect(winner.className).toMatch(/carrier|leaver/);
    left++;
  }
  expect(left).toBeGreaterThan(0);
});

test("the end shows the result, the grades, the coins and the popularity", async () => {
  const server = await open("/match/7", { "GET /api/matches/7": ok(OVER) });
  expect(document.body.textContent).toContain(en["match.final.win.5"]);
  expect(document.body.textContent).toContain(en["match.halfTime.1"]);
  const end = screen.getByRole("region", { name: "Your match" });
  expect(end.textContent).toMatch(/8\.5/);
  expect(end.textContent).toMatch(/\+30/);
  expect(end.textContent).toMatch(/\+12/);
  const own = screen.getAllByRole("listitem").find((item) => item.textContent!.startsWith("Zoé") && item.textContent!.includes("8.5"))!;
  expect(own.className).toContain("yours");
  // Nothing more to wait for.
  await settle(300 * SECOND);
  expect(server.sent("GET /api/matches/7")).toHaveLength(1);
});

test("half-time is told between the two halves", async () => {
  const late: Match = { ...OVER, moments: [...OVER.moments, { minute: 60, side: "away", action: "miss", line: 0, actor: 9, rival: 0 }] };
  await open("/match/7", { "GET /api/matches/7": ok(late) });
  const told = lines().map((line) => line.textContent!);
  const at = (text: string) => told.findIndex((line) => line.includes(text));
  expect(at(en["match.halfTime.1"])).toBe(at("In the back row") + 1);
  expect(at(SCORED)).toBe(at(en["match.halfTime.1"]) + 1);
  expect(told[0]).toContain(en["match.final.win.5"]);
  expect(told.at(-1)).toContain(en["match.opening.1"]);
});

test("someone else's match has no reward, and is told from the home side", async () => {
  await open("/match/7", { "GET /api/matches/7": ok({ ...OVER, you: null, end: { ...OVER.end!, reward: null } }) });
  expect(screen.queryByRole("region", { name: "Your match" })).toBeNull();
  expect(document.body.textContent).toContain(en["match.final.win.5"]);
});

test.each([["/match/99", "GET /api/matches/99", { status: 404, body: { error: "not_found" } }], ["/match/latest", LATEST, ok(null)]])(
  "%s says that there is no such match", async (path, route, answer) => {
    await open(path, { [route]: answer });
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(en["match.missing"]);
    expect(screen.getByRole("link", { name: en["notFound.home"] })).toBeTruthy();
  },
);

test("the final whistle credits the reward by itself, on any screen", async () => {
  const server = await open("/training", {
    "GET /api/progress": ok(playing(false)), "POST /api/progress/settle": ok({ ...playing(true), coins: 130 }),
  });
  await settle(49 * SECOND);
  expect(server.sent("POST /api/progress/settle")).toHaveLength(0);
  await settle(2 * SECOND);
  expect(screen.getByText("130")).toBeTruthy();
  await settle(600 * SECOND);
  expect(server.sent("POST /api/progress/settle")).toHaveLength(1);
});

test.each([[false, "Watch the match live"], [true, "Read the last match report"]])(
  "the home screen shows the club and leads to the match (settled: %s)", async (settled, label) => {
    await open("/", { "GET /api/progress": ok(playing(settled)) });
    expect(document.body.textContent).toContain("Sunday Nap Albion");
    expect(screen.getByRole("link", { name: label }).getAttribute("href")).toBe("/match/7");
  },
);

test("without a match, the home screen does not mention one", async () => {
  await open("/", { "GET /api/progress": ok(PROGRESS) });
  expect(screen.queryByRole("link", { name: /match/i })).toBeNull();
});
