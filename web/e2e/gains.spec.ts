/** The end of an activity, on the screens of phones, tablets and computers. */
import { expect, test } from "@playwright/test";
import { PROGRESS } from "../test/helpers/progress.ts";
import { serveProgress } from "./progress.ts";
import { open, serveAll } from "./screens.ts";

const times = { startedAt: "2027-01-04T11:00:00.000Z", endsAt: "2027-01-04T12:00:00.000Z" };
const gains = { kind: "job", job: "mole-negotiator", coins: 1_234_567, popularity: 10, item: "bin-bag" };
const activity = { kind: "job", job: "mole-negotiator", coins: 1_234_567, ...times, gains };

test.use({ locale: "fr-FR" });

for (const [width, height] of [[320, 568], [360, 560], [390, 664], [664, 320], [740, 340], [820, 1106], [1180, 746], [1366, 650]] as const) {
  test(`${width}x${height}: the gains are in sight with their button, and fly to the purse`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await serveAll(page, true);
    await serveProgress(page, { activity });
    await page.route("**/api/progress/collect", (route) => route.fulfill({ json: { ...PROGRESS, coins: 1_234_667, reward: gains } }));
    await open(page, "/jobs");
    const panel = page.getByRole("region", { name: "Boulot terminé !" });
    for (const row of await panel.getByRole("listitem").all()) await expect(row).toBeInViewport({ ratio: 1 });
    const collect = panel.getByRole("button", { name: "Récolter" });
    await expect(collect).toBeInViewport({ ratio: 1 });
    // The bar hides nothing of it.
    expect(await collect.evaluate((button) => {
      const { left, width: wide, bottom } = button.getBoundingClientRect();
      return button.contains(document.elementFromPoint(left + wide / 2, bottom - 4));
    })).toBe(true);
    await expect(page.getByRole("link", { name: "Boulots : terminé, gains à récolter" })).toBeVisible();
    await collect.click();
    await expect(panel).toBeHidden();
    await expect(page.locator(".purse")).toContainText(/1\s234\s667/);
    await expect(page.locator(".flying")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Prendre ce boulot" })).toBeVisible();
  });
}
