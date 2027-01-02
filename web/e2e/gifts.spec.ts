/** The wheel of the day, in a real browser: it turns, then tells. */
import { expect, test, type Page } from "@playwright/test";
import { PROGRESS } from "../test/helpers/progress.ts";
import { serveProgress } from "./progress.ts";
import { open, serveAll } from "./screens.ts";

test.use({ locale: "fr-FR" });

const SPUN = { ...PROGRESS, coins: 155, spin: { day: 6, ready: false }, daily: { day: 6, part: 5, bonus: 1, item: "bin-bag" } };

async function serveWheel(page: Page, testMode = false) {
  await serveAll(page, true, testMode);
  await serveProgress(page, { spin: { day: 6, ready: true } });
  await page.route("**/api/daily/spin", (route) => route.fulfill({ json: SPUN }));
}

test("the purse and the text wait for the wheel", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await serveWheel(page);
  await open(page, "/gifts");
  await page.getByRole("button", { name: "Lancer la roue" }).click();
  await expect(page.getByText("Et ça tourne")).toBeVisible();
  await expect(page.locator(".purse dd").first()).toHaveText("100");
  await expect(page.getByText("Sac poubelle")).toBeVisible({ timeout: 10_000 });
  await expect(page.locator(".purse dd").first()).toHaveText("155");
});

test("leaving while it turns loses nothing", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await serveWheel(page);
  await open(page, "/gifts");
  await page.getByRole("button", { name: "Lancer la roue" }).click();
  await expect(page.getByText("Et ça tourne")).toBeVisible();
  await page.getByRole("link", { name: "Joueur" }).click();
  await expect(page.locator(".purse dd").first()).toHaveText("155");
});

for (const [width, height] of [[320, 568], [390, 664], [820, 1106], [1366, 650], [664, 320], [844, 340]] as const) {
  test(`${width}x${height}: the wheel, its button, its result and its chances are in sight together`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height });
    await serveWheel(page, true);
    await open(page, "/gifts");
    const button = page.getByRole("button", { name: "Lancer la roue" });
    const whole = async (state: string) => {
      // On a phone held upright the days slide, and the chances come next in the page.
      const phone = width < 560;
      for (const part of phone ? [".wheel", ".week [aria-current]", ".verdict"] : [".wheel", ".week", ".verdict", ".chances"]) await expect.soft(page.locator(part), `${state}: ${part}`).toBeInViewport({ ratio: 0.99 });
      expect.soft((await page.locator(".wheel").boundingBox())!.height, state).toBeGreaterThan(155);
      const hidden = await page.evaluate(() => [document.documentElement, document.querySelector("main")!].map(({ scrollHeight, clientHeight }) => scrollHeight - clientHeight));
      if (!phone) expect.soft(hidden, state).toEqual([0, 0]);
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${width}-${state}.png` });
    };
    await expect(button).toBeInViewport({ ratio: 1 });
    await whole("before");
    const before = await page.locator(".wheel").boundingBox();
    await button.click();
    await expect(page.getByText("Sac poubelle")).toBeVisible();
    await whole("after");
    expect.soft(await page.locator(".wheel").boundingBox(), "the wheel stays in place").toEqual(before);
    await open(page, "/");
    await expect(page.getByRole("link", { name: /Cadeaux du jour/ })).toBeInViewport({ ratio: 1 });
    const [gift, flask] = [(await page.getByRole("link", { name: /Cadeaux du jour/ }).boundingBox())!, (await page.locator(".test-tools summary").boundingBox())!];
    // Beside it, or below it in the strip of a phone on its side.
    expect.soft(gift.x >= flask.x + flask.width - 8 || gift.y >= flask.y + flask.height - 8, "after the flask").toBe(true);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${width}-home.png` });
  });
}
