/** A tablet shows the same picture as a phone or a computer, as large as its screen allows. */
import { expect, test } from "@playwright/test";
import { open, PLAYER, serveAll } from "./screens.ts";

/** What the browser leaves of the screen of common tablets. */
const TABLETS = {
  "small tablet": { width: 600, height: 880 },
  "tablet": { width: 768, height: 954 },
  "recent tablet": { width: 820, height: 1106 },
  "long tablet": { width: 800, height: 1200 },
  "large tablet": { width: 1024, height: 1292 },
  "tablet on its side": { width: 1024, height: 690 },
  "recent tablet on its side": { width: 1180, height: 746 },
  "long tablet on its side": { width: 1280, height: 720 },
  "large tablet on its side": { width: 1366, height: 950 },
};

test.describe.configure({ mode: "parallel" });
// Only with this is the pointer a finger.
test.use({ locale: "fr-FR", hasTouch: true, isMobile: true });
test.skip(({ browserName }) => browserName === "firefox", "Firefox cannot be a tablet in a test");

for (const [name, viewport] of Object.entries(TABLETS)) {
  test(`${name}: every screen of a player fills the window and fits in it`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await serveAll(page, true);
    for (const path of PLAYER) {
      await open(page, path);
      const { rem, hidden, main } = await page.evaluate(() => {
        const box = document.querySelector("main")!;
        return {
          rem: Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
          hidden: [document.documentElement, box].flatMap((element) => [element.scrollHeight - element.clientHeight, element.scrollWidth - element.clientWidth]),
          main: box.getBoundingClientRect().width,
        };
      });
      expect.soft(hidden, path).toEqual([0, 0, 0, 0]);
      if (path === "/") expect.soft(main / viewport.width, path).toBeGreaterThan(0.85);
      // As many letters on a line as on a phone upright, as on a computer on its side.
      expect.soft(viewport.width / rem, path).toBeLessThan(viewport.width < viewport.height ? 38 : 73);
    }
  });
}
