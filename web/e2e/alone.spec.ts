/** Playing without a club. */
import { expect, test } from "@playwright/test";
import { open, serveAlone } from "./screens.ts";

test.use({ locale: "fr-FR" });

for (const [width, height] of [[320, 568], [390, 664], [1366, 650]] as const) {
  test(`${width} px: the page of someone without a club fits, and leads to the clubs`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await serveAlone(page);
    await open(page, "/club");
    await expect(page.locator(".character")).toBeInViewport({ ratio: 0.99 });
    for (const name of ["Trouver un club", "Fonder un club"]) await expect.soft(page.getByRole("link", { name })).toBeInViewport({ ratio: 1 });
    expect.soft(await page.evaluate(() => [document.documentElement, document.querySelector("main")!].map(({ scrollHeight, clientHeight }) => scrollHeight - clientHeight))).toEqual([0, 0]);
    await open(page, "/");
    await expect(page.locator(".notebook").getByRole("link", { name: "Sans club" })).toHaveAttribute("href", "/club");
  });
}
