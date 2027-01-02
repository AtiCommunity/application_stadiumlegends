import { expect, test } from "@playwright/test";
import { card, joined } from "../test/helpers/clubs.ts";
import { PROGRESS, TRAINING } from "../test/helpers/progress.ts";
import { serveProgress } from "./progress.ts";

test.use({ locale: "fr-FR" });

const look = { skin: 0, head: 0, eyes: 0, nose: 0, mouth: 0, ears: 0, hair: 0, hairColor: 0, facialHair: 0 };
const player = { nickname: "Zoé", position: "goalkeeper", look, nationality: "FR", number: 9, passingStyle: "mixed", tacklingStyle: "normal", outfit: {}, club: card("nap") };

for (const width of [320, 390, 768, 1280]) {
  test(`the training ground fits in ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.route("**/api/me", (route) => route.fulfill({ json: { player, account: "guest" } }));
    await serveProgress(page, { coins: 1_234_567, talent: 12_345, energy: 4, nextEnergyAt: "2027-01-04T12:05:00.000Z" });
    await page.route("**/api/jobs", (route) => route.fulfill({ json: { ...TRAINING, activity: { ...TRAINING.activity, kind: "job", job: "sock-matchmaker", coins: 85 }} }));
    await page.goto("/training");
    const fits = async (state: string) =>
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), state).toBeLessThanOrEqual(0);
    await expect(page.getByText("Pas assez d'énergie").first()).toBeVisible();
    await fits("tired");
    // The bar at the bottom hides nothing: the button can be reached above it.
    const last = page.getByRole("button", { name: "S'entraîner" });
    await last.scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const [button, bar] = [await last.boundingBox(), await page.getByRole("navigation").boundingBox()];
    expect(button!.y + button!.height).toBeLessThanOrEqual(bar!.y);
    await page.goto("/jobs");
    await page.getByRole("button", { name: "Prendre ce boulot" }).click();
    await expect(page.getByRole("timer")).toBeVisible();
    await fits("busy");
  });
}

test("the navigation leads to every screen of the player", async ({ page }) => {
  await page.route("**/api/me", (route) => route.fulfill({ json: { player, account: "guest" } }));
  await serveProgress(page, PROGRESS);
  await page.route("**/api/clubs/1", (route) => route.fulfill({ json: joined(player.club) }));
  await page.goto("/");
  for (const [tab, title] of [["Entraînement", "Centre d'entraînement"], ["Boulots", "Agence d'emploi"], ["Boutique", "Boutique"], ["Club", "Olympique de la Sieste"], ["Joueur", "Zoé"]] as const) {
    await page.getByRole("navigation").getByRole("link", { name: tab }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  }
});

test("the training that is being chosen is a picture: nothing moves", async ({ page }) => {
  await page.route("**/api/me", (route) => route.fulfill({ json: { player, account: "guest" } }));
  await serveProgress(page, {});
  await page.goto("/training");
  for (const name of [/^Frappe/, /^Endurance/]) {
    await page.getByRole("button", { name }).click();
    await expect(page.locator(".stage .still")).toBeVisible();
    expect(await page.evaluate(() => [".still", ".training-ground"].map((part) => document.querySelector(part)!.getAnimations({ subtree: true }).length))).toEqual([0, 0]);
  }
});
