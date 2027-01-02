import { expect, test } from "@playwright/test";
import { card } from "../test/helpers/clubs.ts";
import { serveProgress } from "./progress.ts";

test.use({ locale: "fr-FR" });

const look = { skin: 0, head: 0, eyes: 0, nose: 0, mouth: 0, ears: 0, hair: 0, hairColor: 0, facialHair: 0 };
const player = { nickname: "WWWWWWWWWWWWWWWWWWWW", position: "forward", look, nationality: "FR", number: 9, passingStyle: "mixed", tacklingStyle: "normal", outfit: {}, club: { ...card("nap"), game: null, name: "W".repeat(24) } };
const email = `${"w".repeat(60)}@example.org`;

test("no account screen scrolls sideways on the smallest phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const fits = async (screen: string) =>
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), screen).toBeLessThanOrEqual(0);

  await page.route("**/api/me", (route) => route.fulfill({ json: { player, account: "guest" } }));
  await serveProgress(page);
  await page.goto("/");
  await expect(page.getByText("Ton joueur n'existe que dans ce navigateur.")).toBeVisible();
  await fits("invitation");
  for (const path of ["/sign-up", "/login", "/forgot", "/reset", "/confirm", "/settings"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await fits(path);
  }
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page.getByRole("group", { name: "Partir sans contrat ?" })).toBeFocused();
  await fits("guest logout");

  await page.route("**/api/me", (route) => route.fulfill({ json: { player, account: "permanent", email } }));
  await page.goto("/settings");
  await page.getByRole("button", { name: "Supprimer mon compte" }).click();
  await expect(page.getByLabel("Mot de passe", { exact: true })).toBeVisible();
  await fits("deletion");
});

for (const [width, height] of [[1366, 650], [1366, 768], [1024, 690], [1920, 1080], [820, 1106], [390, 664], [320, 568], [844, 390]] as const) {
  test(`${width}x${height}: a guest sees at once how to keep their player`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.route("**/api/me", (route) => route.fulfill({ json: { player: { ...player, nickname: "Zoé" }, account: "guest" } }));
    await serveProgress(page);
    await page.goto("/");
    const sign = page.getByRole("link", { name: "Signer un contrat" });
    await expect(sign).toBeInViewport({ ratio: 1 });
    // Nothing over it.
    expect(await sign.evaluate((link) => {
      const { left, width: wide, top, bottom } = link.getBoundingClientRect();
      return [top + 3, bottom - 3].every((y) => link.contains(document.elementFromPoint(left + wide / 2, y)));
    })).toBe(true);
    await page.getByRole("button", { name: "Plus tard" }).click();
    await expect(sign).toBeHidden();
  });
}

for (const [width, height] of [[320, 568], [390, 664], [664, 320], [844, 390]] as const) {
  test(`${width}x${height}: someone stands beside the forms of the account, under the name of the game`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.route("**/api/me", (route) => route.fulfill({ json: { player: null, account: "none" } }));
    for (const path of ["/login", "/forgot", "/reset", "/confirm"]) {
      await page.goto(path);
      await expect.soft(page.locator(".company .character"), path).toBeInViewport({ ratio: 0.99 });
      await expect.soft(page.getByRole("img", { name: "Stadium Legends" }), path).toBeInViewport({ ratio: 0.99 });
      await expect.soft(page.locator("main h1"), path).toBeInViewport({ ratio: 0.99 });
      const scene = (await page.locator(".company .scene").boundingBox())!;
      const form = (await page.locator("main h1").boundingBox())!;
      expect.soft(scene.y + scene.height <= form.y + 1 || scene.x + scene.width <= form.x + 1, `${path}: nothing over the scene`).toBe(true);
    }
  });
}
