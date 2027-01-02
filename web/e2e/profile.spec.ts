import { expect, test } from "@playwright/test";
import { card } from "../test/helpers/clubs.ts";
import { PLAYERS } from "../test/helpers/rankings.ts";
import { serveProgress } from "./progress.ts";
import { PROGRESS, RECORD } from "../test/helpers/progress.ts";

const WIDE = "É".repeat(20);
const look = { skin: 0, head: 0, eyes: 0, nose: 0, mouth: 0, ears: 0, hair: 0, hairColor: 0, facialHair: 0 };
const long = { ...card("nap"), game: null, name: "W".repeat(24), crest: { shape: 1, colours: 2, symbol: "anchor" } };

for (const locale of ["fr-FR", "en-GB"]) {
  test.describe(locale, () => {
    test.use({ locale, viewport: { width: 320, height: 700 } });
    test("from a page of the ranking to a profile, and back to the same page", async ({ page }) => {
      await page.route("**/api/me", (route) => route.fulfill({ json: { player: { nickname: "Zoé", position: "forward", look, nationality: "FR", number: 9, passingStyle: "mixed", tacklingStyle: "normal", outfit: {}, club: card("nap") }, account: "permanent" } }));
      await serveProgress(page, PROGRESS);
      await page.route("**/api/rankings/players?*", (route) => {
        const from = Number(new URL(route.request().url()).searchParams.get("from") ?? 1);
        return route.fulfill({ json: { ...PLAYERS, from, players: [{ ...PLAYERS.players[2], rank: from, nickname: from > 1 ? WIDE : "Ada" }] } });
      });
      await page.route(`**/api/players/${encodeURIComponent(WIDE)}`, (route) => route.fulfill({
        json: {
          nickname: WIDE, position: "goalkeeper", look, nationality: "FR", number: 9, passingStyle: "mixed", tacklingStyle: "normal", outfit: {}, skills: PROGRESS.skills, club: long, talent: 123_456, rank: 123_456, level: 10, record: { ...RECORD, won: 12_345 },
          trophies: [{ season: 1234, kind: "podium", rank: 3, club: null }, { season: 12, kind: "champion", rank: null, club: long }],
        },
      }));
      await page.goto("/rankings");
      await page.getByRole("button", { name: /50/ }).click();
      await page.getByRole("link", { name: WIDE }).click();
      await expect(page.getByRole("heading", { level: 1, name: WIDE })).toBeVisible();
      await page.getByRole("button", { name: locale === "fr-FR" ? "Trophées" : "Trophies" }).click();
      await expect(page.locator(".trophies li")).toHaveCount(2);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: locale === "fr-FR" ? "Signaler ce joueur" : "Report this player" }).click();
      await expect(page.getByRole("group").last().getByRole("button")).toHaveCount(4);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      await page.goBack();
      await expect(page.getByRole("link", { name: WIDE })).toBeVisible();
    });
  });
}
