/** The tools, the name of the game and the purse share one narrow bar, above the frame of the screen. */
import { expect, test } from "@playwright/test";
import { open, serveAll } from "./screens.ts";

for (const width of [320, 390, 768, 1280]) {
  for (const testMode of [false, true]) {
    test(`${width} px${testMode ? ", test instance" : ""}: nothing at the top covers anything else, nor the frame`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      await serveAll(page, true, testMode);
      await open(page, "/settings");
      // The letters leave their place to the button to the screen before, where there is no room for both.
      const names = [".tools a", ...(testMode ? [".test-tools"] : []), ...(width < 768 ? [] : [".letters"]), ".tools button:last-child", ".brand", ".purse"];
      const boxes = await Promise.all(names.map(async (name) => (await page.locator(name).boundingBox())!));
      for (const [index, { x }] of boxes.entries()) {
        // The name of the game has empty corners.
        if (index > 0) expect(x, names[index]).toBeGreaterThanOrEqual(boxes[index - 1]!.x + boxes[index - 1]!.width - 8);
      }
      const frame = await page.evaluate(() => Number.parseFloat(getComputedStyle(document.querySelector("#root")!, "::after").top));
      const purse = await page.locator(".purse dd").last().boundingBox();
      expect(purse!.y + purse!.height).toBeLessThanOrEqual(frame);
    });
  }
}
