import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Progress } from "../../server/src/api.ts";
import { JOBS } from "../../server/src/content/jobs.ts";
import { App } from "../src/App.tsx";
import { en } from "../src/i18n/en.ts";
import { PROGRESS, TRAINING } from "./helpers/progress.ts";
import { serve, ZOE } from "./helpers/server.ts";

const MINUTE = 60_000;

beforeEach(() => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
  vi.useFakeTimers();
  // This phone is an hour late.
  vi.setSystemTime("2027-01-04T11:00:00Z");
});

afterEach(() => {
  vi.useRealTimers();
});

const answer = (body: Progress) => ({ status: 200, body });
const settle = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));

async function open(routes: Parameters<typeof serve>[0], path = "/training") {
  const server = serve({ "GET /api/me": { status: 200, body: ZOE }, ...routes });
  history.replaceState(null, "", path);
  render(<App />);
  await settle();
  return server;
}

/** Opens the sheet of a choice. */
const sheet = async (name: string) => {
  await click(within(screen.getByRole("list")).getByRole("button", { name: new RegExp(`^${name}`) }));
  return screen.getByRole("region", { name });
};
/** What starts it: the last button of its sheet. */
const button = async (name: string) => within(await sheet(name)).getAllByRole<HTMLButtonElement>("button").at(-1)!;

async function click(element: HTMLElement) {
  fireEvent.click(element);
  await settle();
}

test("the job agency shows its only offer, without a list", async () => {
  await open({}, "/jobs");
  expect(screen.getByRole("region", { name: en["job.mole-negotiator"] }).textContent).toMatch(/25 coins.*1 h/);
  expect(screen.queryByRole("heading", { name: en["jobs.offers"] })).toBeNull();
  expect(screen.queryByRole("heading", { name: "Shooting" })).toBeNull();
  expect(screen.getByRole("link", { name: "Jobs" }).getAttribute("aria-current")).toBe("page");
});

test("the training ground shows the energy and what can be trained", async () => {
  await open({});
  expect(screen.getByText("Energy: 100 / 100")).toBeTruthy();
  expect((await sheet("Shooting")).textContent).toMatch(/10 min.*−10.*6 coins.*\+5/);
  expect(within(screen.getByRole("list")).getAllByRole("button").map(({ textContent }) => textContent)).toEqual(["Shooting 10", "Sprint 10", "Stamina 10"]);
  expect(screen.getByRole("link", { name: "Training" }).getAttribute("aria-current")).toBe("page");
});

test("the player chooses how many hours to work, and sees the pay", async () => {
  const server = await open({ "GET /api/progress": answer({ ...PROGRESS, energy: 0 }), "POST /api/jobs": answer(PROGRESS) }, "/jobs");
  const mole = screen.getByRole("region", { name: en["job.mole-negotiator"] });
  const slider = within(mole).getByRole<HTMLInputElement>("slider", { name: en["jobs.hours"] });
  expect([slider.min, slider.max, slider.value]).toEqual(["1", "10", "1"]);
  fireEvent.change(slider, { target: { value: "8" } });
  expect(mole.textContent).toMatch(/200 coins.*\+8.*8 h/);
  // One hour at a time too, up to the longest day.
  const more = within(mole).getByRole<HTMLButtonElement>("button", { name: en["jobs.hours.more"] });
  await click(more);
  await click(more);
  expect(slider.value).toBe("10");
  expect(more.disabled).toBe(true);
  await click(within(mole).getByRole("button", { name: en["jobs.hours.less"] }));
  await click(within(mole).getByRole("button", { name: en["jobs.hours.less"] }));
  expect(slider.value).toBe("8");
  // Working takes no energy.
  await click(within(mole).getByRole("button", { name: en["training.work"] }));
  expect(server.sent("POST /api/jobs")).toEqual([{ job: "mole-negotiator", hours: 8 }]);
  expect(screen.queryByText(/resignation/)).toBeNull();
});

test("a job says when it would be over, on the clock of the server and with the drinks", async () => {
  const time = (at: string) => new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(Date.parse(at));
  await open({ "GET /api/progress": answer({ ...PROGRESS, speed: 0.1 }) }, "/jobs");
  const mole = screen.getByRole("region", { name: en["job.mole-negotiator"] });
  fireEvent.change(within(mole).getByRole("slider"), { target: { value: "10" } });
  expect(within(mole).getByText(en["jobs.end"]).nextSibling!.textContent).toBe(time("2027-01-04T21:00:00Z"));
});

test("a job starts, and the countdown follows the server's clock", async () => {
  const working: Progress = {
    ...PROGRESS,
    activity: { kind: "job", job: "mole-negotiator", coins: 25, startedAt: "2027-01-04T12:00:00.000Z", endsAt: "2027-01-04T13:00:00.000Z", gains: null },
  };
  const server = await open({ "POST /api/jobs": answer(working) }, "/jobs");
  await click(within(screen.getByRole("region", { name: en["job.mole-negotiator"] })).getByRole("button", { name: en["training.work"] }));
  expect(server.sent("POST /api/jobs")).toEqual([{ job: "mole-negotiator", hours: 1 }]);
  expect(screen.getByRole("timer").textContent).toBe("1:00:00");
  await settle(61_000);
  expect(screen.getByRole("timer").textContent).toBe("58:59");
  // A timer is not announced, unlike a status.
  expect(screen.getByRole("timer").closest("[aria-live], [role=status]")).toBeNull();
});

const GAINS = { kind: "training", skill: "shooting", points: 3, coins: 6, stars: 1 } as const;
const OVER: Progress = { ...TRAINING, trainingsToday: 3, combo: { count: 2, nextPercent: 20 }, activity: { ...TRAINING.activity!, gains: GAINS } };
const list = () => [...document.querySelectorAll(".spoils li")].map((row) => row.textContent);

test("an offer that brings a star shows it in the list and on its sheet", async () => {
  const [first, ...others] = PROGRESS.trainings;
  await open({ "GET /api/progress": answer({ ...PROGRESS, trainings: [{ ...first!, stars: 1 }, ...others] }) });
  expect(within(screen.getByRole("list")).getAllByRole("button").map((button) => button.querySelector("svg") !== null)).toEqual([true, false, false]);
  expect((await sheet("Shooting")).textContent).toContain("6 coins and a star");
  expect((await sheet("Sprint")).textContent).not.toContain("star");
});

test("when the time is up, the gains wait for the player, who collects them", async () => {
  const done: Progress = { ...PROGRESS, trainings: [{ ...PROGRESS.trainings[0]!, level: 1275, points: 5 }, ...PROGRESS.trainings.slice(1)], coins: 106, reward: GAINS };
  const server = await open({ "GET /api/progress": [answer(TRAINING), answer(OVER)], "POST /api/progress/settle": answer(OVER), "POST /api/progress/collect": answer(done) });
  await settle(3.9 * MINUTE);
  expect(server.sent("POST /api/progress/settle")).toHaveLength(0);
  await settle(0.2 * MINUTE);
  expect(server.sent("POST /api/progress/settle")).toHaveLength(1);
  const gains = screen.getByRole("region", { name: en["gains.training"] });
  expect(list()).toEqual(["+3 Shooting", "+6 Coins", "+1 Stars"]);
  expect(gains.textContent).toContain("Combo ×2");
  expect(screen.queryByRole("timer")).toBeNull();
  // However long it takes.
  await settle(600 * MINUTE);
  expect(server.sent("POST /api/progress/collect")).toHaveLength(0);
  const collect = within(gains).getByRole("button", { name: en["gains.collect"] });
  fireEvent.click(collect);
  await click(collect);
  expect(server.sent("POST /api/progress/collect")).toHaveLength(1);
  expect(screen.queryByRole("region", { name: en["gains.training"] })).toBeNull();
  expect(screen.getByRole("status").textContent).toBe(en["gains.collected"]);
  expect(within(screen.getByRole("list")).getByRole("button", { name: /^Shooting/ }).textContent).toContain("1,275");
});

test("what was found at work is among the gains", async () => {
  const activity = { kind: "job", job: "mole-negotiator", coins: 27, startedAt: PROGRESS.now, endsAt: PROGRESS.now, gains: { kind: "job", job: "mole-negotiator", coins: 27, popularity: 1, item: "bin-bag" } } as const;
  await open({ "GET /api/progress": answer({ ...PROGRESS, activity }) }, "/jobs");
  expect(list()).toEqual(["+27 Coins", "+1 Popularity", ` ${en["gains.item"].replace("{item}", en["item.bin-bag"])}`]);
});

test("nothing starts while gains wait, and the screen leads to them", async () => {
  await open({ "GET /api/progress": answer(OVER) }, "/jobs");
  expect(screen.getByText(en["error.uncollected"])).toBeTruthy();
  expect(screen.queryByRole("button", { name: en["training.work"] })).toBeNull();
  await click(screen.getByRole("link", { name: en["gains.go"] }));
  expect(screen.getByRole("button", { name: en["gains.collect"] })).toBeTruthy();
});

test("on any screen, the button of the place shines as soon as it is over, until the gains are collected", async () => {
  await open({ "GET /api/progress": answer(TRAINING), "POST /api/progress/settle": answer(OVER), "POST /api/progress/collect": answer(PROGRESS) }, "/physio");
  const button = (name: string) => within(screen.getByRole("navigation")).getByRole("link", { name });
  expect(button("Training").className).toBe("");
  await settle(4.1 * MINUTE);
  const ready = button("Training: finished, gains to collect");
  expect(ready.classList.contains("ready")).toBe(true);
  await click(ready);
  await click(screen.getByRole("button", { name: en["gains.collect"] }));
  expect(button("Training").classList.contains("ready")).toBe(false);
});

test("a collect that fails says why, and can be pressed again", async () => {
  const server = await open({ "GET /api/progress": answer(OVER), "POST /api/progress/collect": ["unreachable", answer(PROGRESS)] });
  const collect = () => screen.getByRole("button", { name: en["gains.collect"] });
  await click(collect());
  expect(screen.getByText(en["error.unreachable"])).toBeTruthy();
  await click(collect());
  expect(server.sent("POST /api/progress/collect")).toHaveLength(2);
  expect(screen.queryByRole("region", { name: en["gains.training"] })).toBeNull();
});

test("coming back to the tab finishes what ended meanwhile, and only once", async () => {
  const server = await open({ "GET /api/progress": answer(TRAINING), "POST /api/progress/settle": answer(OVER) });
  // The phone slept: time went by, no timer ran.
  vi.setSystemTime("2027-01-04T12:00:00Z");
  fireEvent(document, new Event("visibilitychange"));
  await settle();
  expect(server.sent("POST /api/progress/settle")).toHaveLength(1);
});

test("an activity already over when the page opens is finished at once", async () => {
  const server = await open({
    "GET /api/progress": answer({ ...TRAINING, now: "2027-01-04T18:00:00.000Z" }),
    "POST /api/progress/settle": answer(PROGRESS),
  });
  await settle(1000);
  expect(server.sent("POST /api/progress/settle")).toHaveLength(1);
});

test("an end that the server did not hear is tried again", async () => {
  const server = await open({
    "GET /api/progress": answer({ ...TRAINING, now: "2027-01-04T18:00:00.000Z" }),
    "POST /api/progress/settle": ["unreachable", answer(PROGRESS)],
  });
  await settle(30_000);
  expect(server.sent("POST /api/progress/settle")).toHaveLength(2);
  expect(screen.queryByRole("timer")).toBeNull();
});

test("while busy elsewhere, nothing can start, and the screen says why", async () => {
  const server = await open({ "GET /api/progress": answer(TRAINING) }, "/jobs");
  const work = within(screen.getByRole("region", { name: en["job.mole-negotiator"] })).getByRole("button", { name: en["training.work"] });
  await click(work);
  expect(server.calls.filter(({ route }) => route.startsWith("POST"))).toEqual([]);
  expect(work.getAttribute("aria-disabled")).toBe("true");
  expect(screen.getByText(en["error.busy"])).toBeTruthy();
});

test("the screen of what goes on shows only that", async () => {
  await open({ "GET /api/progress": answer(TRAINING) });
  expect(screen.getByRole("heading", { name: "In training: Shooting" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Train" })).toBeNull();
});

test("what goes on can be cancelled, after a question", async () => {
  const server = await open({ "GET /api/progress": answer(TRAINING), "POST /api/progress/cancel": answer(PROGRESS) });
  await click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.getByText(en["activity.cancel.training"])).toBeTruthy();
  await click(screen.getByRole("button", { name: "Carry on" }));
  expect(server.sent("POST /api/progress/cancel")).toHaveLength(0);
  await click(screen.getByRole("button", { name: "Cancel" }));
  await click(screen.getByRole("button", { name: "Stop anyway" }));
  expect(server.sent("POST /api/progress/cancel")).toHaveLength(1);
  expect(screen.queryByRole("timer")).toBeNull();
});

test("what is out of reach says why", async () => {
  const server = await open({ "GET /api/progress": answer({ ...PROGRESS, energy: 5 }) });
  expect((await sheet("Shooting")).textContent).toContain("Not enough energy");
  await click(await button("Shooting"));
  expect(server.calls.filter(({ route }) => route.startsWith("POST"))).toEqual([]);
});

test("the combo shows what the right choice gains, and what a job ends", async () => {
  const combo = answer({ ...PROGRESS, combo: { count: 2, nextPercent: 20 } });
  await open({ "GET /api/progress": combo });
  expect(screen.getByText("Combo ×2: one of these three adds 20%")).toBeTruthy();
  await click(screen.getByRole("link", { name: "Jobs" }));
  expect(screen.getByText("Working ends your combo ×2.")).toBeTruthy();
});

test("without a combo, the training ground tells how to start one, and the job agency nothing", async () => {
  await open({});
  expect(screen.getByText(/find the right order/)).toBeTruthy();
  await click(screen.getByRole("link", { name: "Jobs" }));
  expect(screen.queryByText(/combo/i)).toBeNull();
});

test("without enough energy, the screen tells when it will be back, then wakes up", async () => {
  const tired = { ...PROGRESS, energy: 2, nextEnergyAt: "2027-01-04T12:10:00.000Z" };
  const server = await open({ "GET /api/progress": [answer(tired), answer({ ...PROGRESS, energy: 3, nextEnergyAt: "2027-01-04T12:24:24.000Z" })] });
  // The shortest training takes 5: two points more after the next one, 14.4 minutes each.
  const time = new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(new Date("2027-01-04T12:38:48Z"));
  expect(screen.getByText(new RegExp(time))).toBeTruthy();
  await settle(11 * MINUTE);
  expect(server.sent("GET /api/progress")).toHaveLength(2);
  expect(screen.getByText("Energy: 3 / 100")).toBeTruthy();
});

test("the screen wakes up once the matches have kicked off", async () => {
  const server = await open({ "GET /api/progress": [answer(PROGRESS), answer({ ...PROGRESS, nextMatch: { at: "2027-01-04T17:00:00.000Z", league: true, opponent: null } })] });
  await settle(60 * MINUTE);
  expect(server.sent("GET /api/progress")).toHaveLength(1);
  await settle(MINUTE);
  expect(server.sent("GET /api/progress")).toHaveLength(2);
});

test("a refusal is explained and the progress read again", async () => {
  const server = await open({ "POST /api/training": { status: 409, body: { error: "busy" } } });
  await click(await button("Shooting"));
  expect(screen.getByRole("alert").textContent).toBe(en["error.busy"]);
  expect(server.sent("GET /api/progress")).toHaveLength(2);
});

test("a server that does not answer leaves the home screen usable", async () => {
  await open({ "GET /api/progress": ["unreachable", answer(PROGRESS)] }, "/");
  expect(screen.getByRole("heading", { name: "Zoé" })).toBeTruthy();
  await click(screen.getByRole("button", { name: "Try again" }));
  expect(screen.getByText("50")).toBeTruthy();
});

test("a job that left the game still shows its countdown", async () => {
  await open({
    "GET /api/progress": answer({ ...TRAINING, activity: { kind: "job", job: "gone", coins: 3, startedAt: TRAINING.activity!.startedAt, endsAt: TRAINING.activity!.endsAt, gains: null } }),
  }, "/jobs");
  expect(screen.getByRole("timer").textContent).toBe("4:00");
});

test("every job has a title and a line", () => {
  for (const job of JOBS) {
    expect(Object.hasOwn(en, `job.${job}`), job).toBe(true);
    expect(Object.hasOwn(en, `job.${job}.line`), job).toBe(true);
  }
});

test("the star of the day says how many trainings are left, until it is given", async () => {
  await open({ "GET /api/progress": answer({ ...PROGRESS, trainingsToday: 2 }) });
  expect(screen.getByText(/Star of the day: 2\/3/)).toBeTruthy();
  cleanup();
  await open({ "GET /api/progress": answer({ ...PROGRESS, trainingsToday: 3 }) });
  expect(screen.queryByText(/Star of the day/)).toBeNull();
});
