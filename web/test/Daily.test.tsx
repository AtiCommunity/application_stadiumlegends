import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import type { DailyReward } from "../../server/src/api.ts";
import { App } from "../src/App.tsx";
import { PROGRESS } from "./helpers/progress.ts";
import { serve, ZOE } from "./helpers/server.ts";

beforeEach(() => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
  vi.stubGlobal("scrollTo", () => {});
});

const ok = (body: unknown) => ({ status: 200, body });

function open(daily: DailyReward, path = "/") {
  const server = serve({
    "GET /api/me": ok(ZOE),
    "GET /api/progress": [ok({ ...PROGRESS, waiting: true }), ok(PROGRESS)],
    "POST /api/progress/visit": ok({ ...PROGRESS, daily }),
  });
  history.replaceState(null, "", path);
  render(<App />);
  return server;
}

const gift = () => screen.findByRole("region", { name: "Gift of the day" });

test("the gift of the day shows its week: what was given, today and what comes next", async () => {
  const server = open({ day: 3, coins: 75 });
  const days = within(await gift()).getAllByRole("listitem");
  expect(days.map((day) => day.textContent)).toEqual([
    "Day 1: 25 coins, received", "Day 2: 50 coins, received", "Day 3: 75 coins, today", "Day 4: 100 coins", "Day 5: a meal", "Day 6: 1 star", "Day 7: 2 stars",
  ]);
  expect(days.findIndex((day) => day.getAttribute("aria-current") === "true")).toBe(2);
  expect(within(await gift()).getByText("75 coins for you!")).toBeTruthy();
  expect(server.sent("POST /api/progress/visit")).toHaveLength(1);
});

test.each([
  [{ day: 5, food: "volcano-curry" }, "Volcano curry: already in your stomach, for a whole day more."],
  [{ day: 6, stars: 1 }, "1 star for you!"],
  [{ day: 7, stars: 2 }, "2 stars for you!"],
])("what it says: %o", async (daily, text) => {
  open(daily);
  expect(within(await gift()).getByText(text)).toBeTruthy();
});

test("it waits for the player's screen, and closing it gives the focus back to the page", async () => {
  open({ day: 1, coins: 25 }, "/training");
  await screen.findByRole("heading", { level: 1 });
  expect(screen.queryByRole("region", { name: "Gift of the day" })).toBeNull();
  await userEvent.click(screen.getByRole("link", { name: "Player" }));
  await userEvent.click(within(await gift()).getByRole("button", { name: "Thanks!" }));
  expect(screen.queryByRole("region", { name: "Gift of the day" })).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
  await userEvent.click(screen.getByRole("link", { name: "Training" }));
  await userEvent.click(screen.getByRole("link", { name: "Player" }));
  expect(screen.queryByRole("region", { name: "Gift of the day" })).toBeNull();
});

test("nothing is asked nor shown when nothing waits", async () => {
  const server = serve({ "GET /api/me": ok(ZOE) });
  history.replaceState(null, "", "/");
  render(<App />);
  await screen.findByText("Next match in");
  expect(server.sent("POST /api/progress/visit")).toHaveLength(0);
  expect(screen.queryByRole("region", { name: "Gift of the day" })).toBeNull();
});
