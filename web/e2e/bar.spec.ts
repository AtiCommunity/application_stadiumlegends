/** The round buttons of a phone: large, named, on one row upright and one column on its side, which slide under the finger. */
import { expect, test } from "@playwright/test";
import { serveProgress } from "./progress.ts";
import { open, serveAll } from "./screens.ts";

test.use({ locale: "fr-FR", hasTouch: true });

const NAMES = { "/": "Joueur", "/shop": "Boutique", "/club": "Club", "/training": "Entraînement", "/physio": "Kiné", "/leagues/2/1": "Classements", "/mail": "Courrier" };
const JOB = { kind: "job", job: "pie-taster", coins: 69, startedAt: "2027-01-04T11:00:00.000Z", endsAt: "2027-01-04T14:00:00.000Z", gains: null };

for (const [width, height] of [[320, 568], [390, 664], [430, 800], [568, 280], [664, 320], [844, 340]] as const) {
  const side = width > height;
  test(`${width}x${height}: the current screen is in sight with its name, and the others one swipe away`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await serveAll(page, true);
    for (const [path, name] of Object.entries(NAMES)) {
      await open(page, path);
      await expect.soft(page.locator(".tabs a[aria-current]"), path).toBeInViewport({ ratio: 1 });
      await expect.soft(page.locator(".tabs .here"), path).toHaveText(name);
      await expect.soft(page.locator(".tabs .here"), path).toBeInViewport({ ratio: 0.97 });
    }
    // Large, and one of them is cut: there are more.
    const boxes = await page.locator(".tabs a").evaluateAll((all) => all.map((link) => link.getBoundingClientRect().toJSON() as DOMRect));
    for (const box of boxes) expect.soft(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
    const [start, size] = side ? ["y", height] as const : ["x", width] as const;
    for (const box of boxes) expect.soft(box[start === "x" ? "y" : "x"], "on one line").toBeCloseTo(boxes[0]![start === "x" ? "y" : "x"], 0);
    expect(boxes.filter((box) => box[start] >= 0 && box[start] + box.width <= size).length).toBeLessThan(9);
    // Only the bar slides, not the page.
    const row = page.locator(".swiped");
    await row.evaluate((element) => element.scrollTo({ left: 0, top: 0, behavior: "instant" }));
    await expect(page.getByRole("link", { name: "Joueur", exact: true })).toBeInViewport({ ratio: 1 });
    await expect(page.locator(".edge.before")).toHaveCount(0);
    for (let times = 0; times < 4 && await page.locator(".edge.after").count() > 0; times++) {
      await page.locator(".edge.after").click();
      await page.waitForTimeout(600);
    }
    await expect(page.getByRole("link", { name: "Courrier" })).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => [scrollX, scrollY])).toEqual([0, 0]);
    // The keyboard brings them into sight too.
    await page.getByRole("link", { name: "Joueur", exact: true }).focus();
    await expect(page.getByRole("link", { name: "Joueur", exact: true })).toBeInViewport({ ratio: 1 });
  });

  test(`${width}x${height}: what happens out of sight shows at the edge`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await serveAll(page, true);
    await serveProgress(page, { news: { letters: 3, chat: false, requests: true }, activity: JOB } as never);
    await open(page, "/");
    await expect(page.locator(".edge.after.news")).toBeInViewport({ ratio: 1 });
    await open(page, "/mail");
    await expect(page.locator(".edge.before.news")).toBeInViewport({ ratio: 1 });
    await expect(page.locator(".edge.before .left")).toHaveText("2:00:00");
  });
}

for (const [width, height] of [[360, 560], [390, 664], [664, 320]] as const) {
  test(`${width}x${height}: gains that wait out of sight shine at the edge, which leads to them`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await serveAll(page, true);
    const gains = { kind: "job", job: JOB.job, coins: 69, popularity: 3, item: null };
    await serveProgress(page, { activity: { ...JOB, endsAt: "2027-01-04T12:00:00.000Z", gains } });
    await open(page, "/mail");
    await expect(page.locator(".edge .ready")).toBeInViewport({ ratio: 1 });
    await page.locator(".edge:has(.ready)").click();
    await expect(page.getByRole("button", { name: "Récolter" })).toBeVisible();
    await expect(page.locator(".tabs a.ready")).toBeInViewport({ ratio: 1 });
  });
}

test("a computer shows them all, without edges", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 650 });
  await serveAll(page, true);
  await open(page, "/");
  for (const link of await page.locator(".tabs a").all()) await expect(link).toBeInViewport({ ratio: 1 });
  await expect(page.locator(".edge")).toHaveCount(0);
});

test("the buttons follow the day of a player, for the eye and for the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 650 });
  await serveAll(page, true);
  await open(page, "/");
  const names = ["Joueur", "Club", "Entraînement", "Boulots", "Kiné", "Boutique", "Buvette", "Classements", "Courrier"];
  const links = page.locator(".tabs a");
  expect(await links.evaluateAll((all) => all.map((link) => link.getAttribute("title")))).toEqual(names);
  const lefts = await links.evaluateAll((all) => all.map((link) => link.getBoundingClientRect().left));
  expect(lefts).toEqual([...lefts].sort((a, b) => a - b));
  await links.first().focus();
  for (const name of names.slice(1)) {
    await page.keyboard.press("Tab");
    await expect(page.locator(".tabs a:focus")).toHaveAttribute("title", name);
  }
});
