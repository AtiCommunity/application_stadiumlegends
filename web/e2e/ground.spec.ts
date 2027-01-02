import { expect, test } from "@playwright/test";
import { joined, SQUIRRELS } from "../test/helpers/clubs.ts";
import { open, serveAll } from "./screens.ts";

/** Phones, a phone on its side, a tablet and computers, low windows included. */
const SIZES = [[320, 568], [390, 664], [412, 915], [844, 340], [768, 700], [1024, 600], [1280, 700], [1366, 650], [1920, 1080]] as const;

test("whatever the window, nothing on the ground of the club covers what is pressed, even with a fortune", async ({ page }) => {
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
  }
});
