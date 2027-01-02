import { expect, test } from "@playwright/test";
import { LETTERS, open, serveAll } from "./screens.ts";

test.use({ locale: "fr-FR", hasTouch: true });

for (const [name, viewport] of Object.entries({ "small phone": { width: 320, height: 568 }, phone: { width: 390, height: 664 }, laptop: { width: 1366, height: 650 } })) {
  test(`${name}: letters are read and answered in the window, however long they are`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await serveAll(page, true);
    await open(page, "/");
    await page.getByRole("button", { name: /^Courrier/ }).click();
    const box = page.getByRole("dialog", { name: "Courrier" });
    const fits = async (what: string) => {
      expect.soft(await box.evaluate((window_) => [window_.scrollHeight - window_.clientHeight, window_.scrollWidth - window_.clientWidth]), what).toEqual([0, 0]);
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
