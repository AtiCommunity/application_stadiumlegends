import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { App } from "../src/App.tsx";
import { en } from "../src/i18n/en.ts";
import { PROGRESS } from "./helpers/progress.ts";
import { serve, ZOE } from "./helpers/server.ts";

beforeEach(() => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
  vi.stubGlobal("scrollTo", () => {});
});

const ok = (body: unknown) => ({ status: 200, body });
const club = { ...ZOE.player!.club, game: null, side: 1, name: "The Spare Keys" };

test("the end of a season says what it brought, then leaves the place to the gift of the day", async () => {
  const server = serve({
    "GET /api/me": ok(ZOE),
    "GET /api/progress": [ok({ ...PROGRESS, waiting: true }), ok(PROGRESS)],
    "POST /api/progress/visit": ok({
      ...PROGRESS,
      daily: { day: 1, coins: 25 },
      trophies: [
        { season: 2, kind: "podium", rank: 2, club: null, stars: 5 },
        { season: 2, kind: "champion", rank: null, club, stars: 5 },
        { season: 2, kind: "arrivals", rank: 1, club: null, stars: 3 },
        { season: 1, kind: "promoted", rank: null, club, stars: 3 },
      ],
    }),
  });
  history.replaceState(null, "", "/");
  render(<App />);
  const season = await screen.findByRole("region", { name: en["season.title"] });
  const lines = within(season).getAllByRole("listitem").map((line) => line.textContent);
  expect(lines[0]).toMatch(/No\. 2 .*5 stars/);
  expect(lines[1]).toMatch(/The Spare Keys.*5 stars/);
  expect(lines[2]).toMatch(/No\. 1 .*3 stars/);
  expect(lines[3]).toMatch(/The Spare Keys.*3 stars/);
  expect(screen.queryByRole("region", { name: en["daily.title"] })).toBeNull();
  await userEvent.click(within(season).getByRole("button", { name: en["season.close"] }));
  expect(await screen.findByRole("region", { name: en["daily.title"] })).toBeTruthy();
  expect(screen.queryByRole("region", { name: en["season.title"] })).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
  expect(server.sent("POST /api/progress/visit")).toHaveLength(1);
});
