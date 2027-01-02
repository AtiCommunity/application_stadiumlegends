import { expect, test } from "@playwright/test";
import { open, serveAll } from "./screens.ts";

for (const path of ["/jobs", "/training", "/physio"]) {
  test(`${path}: the sheet of the choice stands in the bottom right corner`, async ({ page }) => {
    await serveAll(page, true);
    await page.setViewportSize({ width: 1366, height: 768 });
    await open(page, path);
    const [stage, sheet] = await Promise.all([".stage", ".sheet"].map((name) => page.locator(name).boundingBox()));
    expect(stage!.x + stage!.width - sheet!.x - sheet!.width).toBeLessThan(16);
    expect(stage!.y + stage!.height - sheet!.y - sheet!.height).toBeLessThan(16);
  });
}
