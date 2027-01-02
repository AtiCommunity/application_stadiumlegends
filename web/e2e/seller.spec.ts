/** The seller is the heart of a shop: on every screen, they stand between the shelves and their face is in full view. */
import { expect, test } from "@playwright/test";
import { open, serveAll } from "./screens.ts";

const SCREENS = {
  "small phone": [360, 560],
  "phone": [390, 664],
  "small phone on its side": [664, 320],
  "phone on its side": [844, 340],
  "tablet": [820, 1106],
  "tablet on its side": [1180, 746],
  "computer": [1366, 650],
} as const;

for (const [name, [width, height]] of Object.entries(SCREENS)) {
  test(`${name}: nothing hides the seller`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await serveAll(page, true);
    for (const path of ["/shop", "/snacks"]) {
      await open(page, path);
      await expect(page.locator(".seller .portrait")).toBeVisible();
      const { face, top, bottom, left, right } = await page.evaluate(() => {
        const box = document.querySelector(".seller .portrait")!.getBoundingClientRect();
        const middle = box.x + box.width / 2;
        const items = [...document.querySelectorAll(".with-seller li")].map((item) => item.getBoundingClientRect());
        return {
          // From the nose to an eye and its brow.
          face: box.height * 0.16,
          top: box.top,
          bottom: box.top + box.height * 0.8,
          left: middle - Math.max(...items.filter((item) => item.right < middle).map((item) => item.right)),
          right: Math.min(...items.filter((item) => item.left > middle).map((item) => item.left)) - middle,
        };
      });
      expect(left, `left of the face on ${path}`).toBeGreaterThan(face);
      expect(right, `right of the face on ${path}`).toBeGreaterThan(face);
      expect(top, `top of ${path}`).toBeGreaterThanOrEqual(0);
      expect(bottom, `bottom of ${path}`).toBeLessThanOrEqual(height);
    }
  });
}
