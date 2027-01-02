import { expect, test } from "@playwright/test";
import { joined, SQUIRRELS } from "../test/helpers/clubs.ts";
import { open, serveAll } from "./screens.ts";

/** Phones, a phone on its side, a tablet and computers, low windows included. */
const SIZES = [[320, 568], [390, 664], [412, 915], [844, 340], [768, 700], [1024, 600], [1280, 700], [1366, 650], [1920, 1080]] as const;

test("whatever the window, nothing on the ground of the club covers what is pressed, and the manager is in front of the stands", async ({ page }) => {
  await serveAll(page, true);
  const club = joined({ ...SQUIRRELS, id: 1 }, "president");
  const words = "We seldom run, we sometimes win, but the snack bar is always full. Looking for a goalkeeper with their own gloves.";
  await page.route(/\/api\/clubs\/1$/, (route) => route.fulfill({ json: { ...club, words, inside: { ...club.inside!, coins: 9_999, stars: 9_999 } } }));
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    await open(page, "/club");
    // The stadium is behind everything: it is pressed wherever it shows.
    const covered = await page.locator(".ground button:not(.stand)").evaluateAll((buttons) => buttons.filter((button) => {
      const { x, y, width, height } = button.getBoundingClientRect();
      return !button.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    }).map((button) => button.textContent || button.getAttribute("data-upgrade")));
    expect.soft(covered, `${width} x ${height}`).toEqual([]);
    // Everything has its own place, with the ground showing around it.
    const hidden = await page.locator(".ground").evaluate((ground) => {
      const things = ["[data-upgrade=coach]", "[data-upgrade=manager]", ".crest-board", ".fence", ".flip-chart"]
        .map((name) => ({ name, box: ground.querySelector(name)!.getBoundingClientRect() }));
      return things.flatMap((a, index) => things.slice(index + 1)
        .filter((b) => a.box.left < b.box.right && b.box.left < a.box.right && a.box.top < b.box.bottom && b.box.top < a.box.bottom)
        .map((b) => `${a.name} ${b.name}`));
    });
    expect.soft(hidden, `${width} x ${height}`).toEqual([]);
    // The manager stands on the grass, in front of the stands.
    const [feet, foot, edge] = await page.locator(".ground").evaluate((ground) => {
      const box = (selector: string) => ground.querySelector(selector)!.getBoundingClientRect();
      return [box("[data-upgrade=manager]").bottom, box(".stand").bottom, box(".turf").top];
    });
    expect.soft(feet!, `${width} x ${height}`).toBeGreaterThan(foot! + 10);
    expect.soft(foot!, `${width} x ${height}`).toBeGreaterThan(edge!);
  }
});

for (const [width, height] of [[390, 664], [664, 320]] as const) {
  test(`${width}x${height}: the window of a person shows them beside its button`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await serveAll(page, true);
    for (const person of ["coach", "manager"]) {
      await open(page, "/club");
      await page.locator(`.ground [data-upgrade=${person}]`).click();
      await expect(page.locator("dialog .upgrade-scene .character"), person).toBeInViewport({ ratio: 1 });
      await expect(page.locator("dialog .upgrade .button"), person).toBeInViewport({ ratio: 1 });
    }
  });
}
