import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import type { DailyReward } from "../../server/src/api.ts";
import { App } from "../src/App.tsx";
import { en } from "../src/i18n/en.ts";
import { PROGRESS } from "./helpers/progress.ts";
import { serve, ZOE } from "./helpers/server.ts";

beforeEach(() => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
  vi.stubGlobal("scrollTo", () => {});
});

const ok = (body: unknown) => ({ status: 200, body });
const WAITING = { ...PROGRESS, spin: { day: 3, ready: true } };
const DONE = { ...PROGRESS, spin: { day: 3, ready: false } };

function open(path: string, daily: Partial<DailyReward> = {}) {
  const server = serve({
    "GET /api/me": ok(ZOE),
    "GET /api/progress": ok(WAITING),
    "POST /api/daily/spin": ok({ ...DONE, coins: 155, daily: { day: 3, part: 0, bonus: 0, ...daily } }),
  });
  history.replaceState(null, "", path);
  render(<App />);
  return server;
}

const spin = async () => userEvent.click(await screen.findByRole("button", { name: en["gifts.action"] }));

test("a mark at the top says that a spin waits, until the wheel has turned", async () => {
  const server = open("/", { coins: 55 });
  await userEvent.click(await screen.findByRole("link", { name: en["gifts.waiting"] }));
  expect(await screen.findByRole("heading", { level: 1, name: en["gifts.title"] })).toBeTruthy();
  expect(server.sent("POST /api/daily/spin")).toHaveLength(0);
  await spin();
  expect(await screen.findByText("55 coins for you!")).toBeTruthy();
  expect(screen.queryByRole("button", { name: en["gifts.action"] })).toBeNull();
  expect(screen.getByText(en["gifts.next"])).toBeTruthy();
  expect(server.sent("POST /api/daily/spin")).toHaveLength(1);
  await userEvent.click(screen.getByRole("link", { name: "Player" }));
  expect(await screen.findByRole("link", { name: en["gifts.title"] })).toBeTruthy();
});

test("the week: what is done, today and what comes next, with the stars of the last two days", async () => {
  open("/gifts");
  const days = within(await screen.findByRole("region", { name: en["gifts.week"] })).getAllByRole("listitem");
  expect(days.map((day) => day.querySelector(".unseen")!.textContent)).toEqual([
    "Day 1: one spin, done", "Day 2: one spin, done", "Day 3: one spin, today", "Day 4: one spin", "Day 5: one spin", "Day 6: one spin + 1 star", "Day 7: one spin + 2 stars",
  ]);
});

test("the chances are written, and make 100%", async () => {
  open("/gifts");
  const lines = within(await screen.findByRole("region", { name: en["gifts.chances"] })).getAllByRole("listitem").map((line) => line.textContent!);
  expect(lines[0]).toContain("110 coins 28%");
  expect(lines.at(-1)).toContain("A legendary item 2%");
  expect(lines.reduce((sum, line) => sum + Number(/(\d+)%/.exec(line)![1]), 0)).toBe(100);
});

test.each<[Partial<DailyReward>, string]>([
  [{ food: "volcano-curry" }, "Volcano curry: already eaten, points included."],
  [{ food: "turbo-syrup" }, "Turbo syrup: already drunk. It works for 7 days."],
  [{ popularity: 10 }, "+10 popularity for you!"],
  [{ stars: 1, day: 7, bonus: 2 }, "1 star for you! And 2 stars for day 7!"],
  [{ item: "bin-bag" }, "Bin bag: it waits in your locker. Open the locker"],
])("what it says: %o", async (daily, text) => {
  open("/gifts", daily);
  await spin();
  await vi.waitFor(() => expect(document.querySelector(".won")?.textContent).toBe(text));
});

test("already spun in another tab: it says so and shows the day as done", async () => {
  serve({
    "GET /api/me": ok(ZOE),
    "GET /api/progress": [ok(WAITING), ok(DONE)],
    "POST /api/daily/spin": { status: 409, body: { error: "already_spun" } },
  });
  history.replaceState(null, "", "/gifts");
  render(<App />);
  await spin();
  expect(await screen.findByText(en["error.already_spun"])).toBeTruthy();
  expect(await screen.findByText(en["gifts.done"])).toBeTruthy();
});
