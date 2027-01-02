import { expect, test } from "@playwright/test";
import { badge, card } from "../test/helpers/clubs.ts";
import { GOAL, MATCH, OVER } from "../test/helpers/match.ts";
import { serveProgress } from "./progress.ts";

test.use({ locale: "fr-FR" });

const look = { skin: 0, head: 0, eyes: 0, nose: 0, mouth: 0, ears: 0, hair: 0, hairColor: 0, facialHair: 0 };
const player = { nickname: "WWWWWWWWWWWWWWWWWWWW", position: "forward", look, nationality: "FR", number: 9, passingStyle: "mixed", tacklingStyle: "normal", outfit: {}, club: card("odd-socks") };
const LONGEST = { name: player.nickname, position: "midfielder" };

for (const width of [320, 390, 768, 1280]) {
  test(`a match is followed live, then read, in ${width} px`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.setViewportSize({ width, height: 700 });
    await page.route("**/api/me", (route) => route.fulfill({ json: { player, account: "guest" } }));
    await serveProgress(page);
    // The clock of these answers runs faster: one second between two moments.
    const clubs = {
      home: { club: badge("odd-socks", 2), players: MATCH.home.players.map(() => LONGEST) },
      away: { club: { ...badge("cheese"), game: null, name: "W".repeat(24) }, players: MATCH.away.players.map(() => LONGEST) },
    };
    const soon = (match: typeof MATCH) => ({ ...match, ...clubs, nextAt: match.nextAt && new Date(Date.parse(match.now) + 1000).toISOString() });
    const answers = [MATCH, GOAL, OVER].map(soon);
    await page.route("**/api/matches/7", (route) => route.fulfill({ json: answers.length > 1 ? answers.shift() : answers[0] }));
    await page.goto("/match/7");
    const fits = async (state: string) =>
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), state).toBeLessThanOrEqual(0);
    await expect(page.getByText("En direct", { exact: true })).toBeVisible();
    // The shirts of both sides stand around the score, with the minute of the last moment.
    await expect(page.locator(".jersey")).toHaveCount(2);
    await expect(page.locator(".badge.live b")).toHaveText(/^\d+'$/);
    await expect(page.locator(".match-stage .carrier")).toBeVisible();
    await fits("live");
    await expect(page.getByRole("group", { name: "Score" })).toHaveText("1 - 0");
    await expect(page.getByText("Terminé", { exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: "Ton match" })).toContainText("8,5");
    await expect(page.locator(".match-stage")).toHaveCount(0);
    await fits("over");
    // The score stays in sight at the bottom of the page.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(page.getByRole("group", { name: "Score" })).toBeInViewport();
    expect(errors).toEqual([]);
  });
}

test("a replay stops and goes on with every movement, even those still to come", async ({ page }) => {
  await page.route("**/api/me", (route) => route.fulfill({ json: { player, account: "guest" } }));
  await serveProgress(page);
  await page.route("**/api/matches/7", (route) => route.fulfill({ json: OVER }));
  await page.goto("/match/7");
  await page.getByRole("button", { name: "Revoir le match" }).click();
  const states = () => page.evaluate(() =>
    document.querySelector(".match-stage .leaving")!.getAnimations().map(({ playState, playbackRate }) => [playState, playbackRate]));
  await page.getByRole("button", { name: "Pause" }).click();
  expect(await states()).toEqual([["paused", 1]]);
  await page.getByRole("button", { name: "Vitesse : ×1" }).click();
  await page.getByRole("button", { name: "Reprendre" }).click();
  expect(await states()).toEqual([["running", 2]]);
});
