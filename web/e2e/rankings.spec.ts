import { expect, test } from "@playwright/test";
import { card } from "../test/helpers/clubs.ts";
import { PROGRESS } from "../test/helpers/progress.ts";
import { CLUB_RANKING, LEAGUE, PLAYERS } from "../test/helpers/rankings.ts";
import { serveProgress } from "./progress.ts";

test.use({ locale: "fr-FR" });

const WIDE = "W".repeat(20);
const look = { skin: 0, head: 0, eyes: 0, nose: 0, mouth: 0, ears: 0, hair: 0, hairColor: 0, facialHair: 0 };
const long = { game: null, side: 1, name: "W".repeat(24), crest: { shape: 1, colours: 2, symbol: "anchor" } };
const rival = { nickname: WIDE, talent: 12_345, gap: 9999 };

for (const width of [320, 390, 768, 1280]) {
  test(`rankings and leagues are read in ${width} px`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width, height: 700 });
    await page.route("**/api/me", (route) => route.fulfill({ json: { player: { nickname: WIDE, position: "forward", look, nationality: "FR", number: 9, passingStyle: "mixed", tacklingStyle: "normal", outfit: {}, club: card("nap") }, account: "guest" } }));
    await serveProgress(page, { ...PROGRESS, standing: { rank: 123_456, change: -12_345, rival, guest: false }, nextMatch: { ...PROGRESS.nextMatch, opponent: long } });
    const players = Array.from({ length: 50 }, (_, index) => ({
      ...PLAYERS.players[index % 3]!, rank: 100_001 + index, nickname: WIDE, talent: 12_345, position: "goalkeeper" as const, you: index === 40, club: long,
    }));
    await page.route("**/api/rankings/players?*", (route) => route.fulfill({ json: { from: 100_001, total: 200_000, you: { rank: 100_041, change: 3, rival, guest: false }, players } }));
    await page.route("**/api/rankings/clubs", (route) => route.fulfill({ json: { ...CLUB_RANKING, clubs: CLUB_RANKING.clubs.map((club, index) => (index % 3 ? club : { ...club, ...long })) } }));
    await page.route("**/api/leagues/2/1", (route) => route.fulfill({
      json: { ...LEAGUE, places: LEAGUE.places.map((place, index) => ({ ...place, scored: 999, points: 315, played: 105, club: index % 3 ? place.club : { ...place.club!, ...long } })) },
    }));
    const fits = async (state: string) =>
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), state).toBeLessThanOrEqual(0);

    await page.goto("/");
    await expect(page.getByText("Prochain match", { exact: true })).toBeVisible();
    await fits("home");
    await page.getByRole("link", { name: "Classements" }).click();
    await page.getByRole("link", { name: "Joueurs", exact: true }).click();
    await expect(page.locator(".ranking .you")).toBeInViewport();
    await fits("players");
    await page.getByRole("link", { name: "Clubs", exact: true }).click();
    await expect(page.getByText("Ton club")).toBeInViewport();
    await fits("clubs");
    await page.getByRole("link", { name: "Ligue", exact: true }).click();
    await expect(page.getByRole("table")).toContainText("Montée");
    await fits("league");
    expect(await page.locator("table.league").evaluate((table) => table.getBoundingClientRect().right <= innerWidth)).toBe(true);
    expect(errors).toEqual([]);
  });
}
