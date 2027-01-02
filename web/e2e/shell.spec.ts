import { expect, test } from "@playwright/test";

const tagline = { English: "Your career starts on the bench.", Français: "Ta carrière commence sur le banc." };

for (const width of [320, 390, 768, 1280]) {
  test(`no horizontal scrolling at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    for (const path of ["/", "/nowhere", "/legal", "/privacy"]) {
      await page.goto(path);
      for (const language of ["English", "Français"]) {
        await page.getByRole("button", { name: language }).click();
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${path} in ${language}`).toBeLessThanOrEqual(0);
      }
    }
  });
}

for (const [width, height] of [[320, 568], [390, 664], [768, 1024], [1366, 650]] as const) {
  test(`${width} px: the languages are inside the goal, away from its bar and from the logo`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const languages = (await page.locator(".top .languages").boundingBox())!;
    const bar = await page.evaluate(() => {
      const { top, borderTopWidth } = getComputedStyle(document.querySelector("#root")!, "::after");
      return parseFloat(top) + parseFloat(borderTopWidth) + 5;
    });
    expect(languages.y).toBeGreaterThan(bar);
    const logo = (await page.getByRole("img", { name: "Stadium Legends" }).boundingBox())!;
    expect(logo.x + logo.width).toBeLessThanOrEqual(languages.x);
    const scene = (await page.locator(".scene").boundingBox())!;
    expect(languages.y + languages.height).toBeLessThanOrEqual(scene.y);
  });
}

test("switching language works and no console error appears", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByText(tagline.English)).toBeVisible();
  await page.getByRole("button", { name: "Français" }).click();
  await expect(page.getByText(tagline.Français)).toBeVisible();
  await page.reload();
  await expect(page.getByText(tagline.Français)).toBeVisible();
  // Proves that the style sheet is applied: the content policy did not block it.
  await expect(page.locator("html")).toHaveCSS("background-color", "rgb(23, 103, 216)");
  expect(errors).toEqual([]);
});
