import { expect, test } from "@playwright/test";
import { LETTERS, open, serveAll } from "./screens.ts";

test.use({ locale: "fr-FR", hasTouch: true });

for (const [name, viewport] of Object.entries({ "small phone": { width: 320, height: 568 }, phone: { width: 390, height: 664 }, laptop: { width: 1366, height: 650 } })) {
  test(`${name}: letters are read and answered on their page, however long they are`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await serveAll(page, true);
    await open(page, "/");
    await page.getByRole("link", { name: /^Courrier/ }).click();
    const box = page.locator("main");
    const fits = async (what: string) => {
      const [down, across] = await box.evaluate((window_) => [window_.scrollHeight - window_.clientHeight, window_.scrollWidth - window_.clientWidth]);
      expect.soft(across, what).toBe(0);
      // On a phone, the list is a page that scrolls.
      if (viewport.width > 560 || what !== "the box") expect.soft(down, what).toBe(0);
      const small = await box.evaluate((window_) => [...window_.querySelectorAll("button, a")].map((button) => button.getBoundingClientRect())
        .filter(({ width, height }) => width > 0 && (width < 44 || height < 24)).length);
      expect.soft(small, `${what}: small buttons`).toBe(0);
    };
    await expect(box.getByRole("listitem")).toHaveCount(LETTERS.letters.length);
    await fits("the box");
    await box.getByRole("listitem").first().getByRole("button").click();
    await expect(box.getByRole("button", { name: "Répondre" })).toBeInViewport({ ratio: 1 });
    await fits("a letter");
    await box.getByRole("button", { name: "Répondre" }).click();
    await expect(box.getByRole("button", { name: "Envoyer" })).toBeInViewport({ ratio: 1 });
    await fits("an answer");
  });
}

test("the longest name of a sender does not run under the date", async ({ page }) => {
  for (const [width, height] of [[390, 664], [1024, 600]] as const) {
    await page.setViewportSize({ width, height });
    await serveAll(page, true);
    await open(page, "/mail");
    expect(await page.locator(".letter-box li b").first().evaluate((name) => name.scrollWidth - name.clientWidth), `${width} px`).toBeLessThanOrEqual(0);
    const range = await page.locator(".letter-box li b").first().evaluate((name) => {
      const words = document.createRange();
      words.selectNodeContents(name);
      return words.getBoundingClientRect().right;
    });
    expect(range, `${width} px`).toBeLessThanOrEqual((await page.locator(".letter-box li time").first().boundingBox())!.x);
  }
});
