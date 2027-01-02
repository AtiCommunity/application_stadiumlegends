import { expect, test, type Page } from "@playwright/test";
import { card } from "../test/helpers/clubs.ts";
import { serveProgress } from "./progress.ts";

const look = { skin: 0, head: 0, eyes: 0, nose: 0, mouth: 0, ears: 0, hair: 0, hairColor: 0, facialHair: 0 };
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** The server of these tests has no database: the answers about the player are written here. */
async function serve(page: Page) {
  await serveProgress(page);
  let player: object | null = null;
  await page.route("**/api/me", (route) => route.fulfill({ json: { player, account: player ? "guest" : "none" } }));
  await page.route("**/api/player", (route) => {
    player = { look, passingStyle: "mixed", tacklingStyle: "normal", outfit: {}, club: card("nap"), ...player, ...route.request().postDataJSON() };
    return route.fulfill({ status: route.request().method() === "POST" ? 201 : 200, json: player });
  });
}

test("a player is created with the keyboard only, on the smallest phone", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Safari only tabs to text fields unless a system setting says otherwise");
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.setViewportSize({ width: 320, height: 568 });
  await serve(page);
  await page.goto("/");
  const next = page.getByRole("button", { name: "Next: Nose" });
  const counter = page.getByRole("listitem").filter({ has: next }).getByRole("status");
  const before = await counter.textContent();
  for (let presses = 0; presses < 20 && !(await next.evaluate((element) => element === document.activeElement)); presses++) {
    await page.keyboard.press("Tab");
  }
  await page.keyboard.press("Enter");
  await expect(counter).not.toHaveText(before!);
  const nickname = page.getByLabel("Nickname");
  for (let presses = 0; presses < 20 && !(await nickname.evaluate((element) => element === document.activeElement)); presses++) {
    await page.keyboard.press("Tab");
  }
  await page.keyboard.type("Zoé");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Zoé has signed!" })).toBeVisible();
  // The content policy did not block anything in the drawing.
  expect(errors).toEqual([]);
});

for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [1280, 800]] as const) {
  test(`creation, contract, home and dressing room fit in ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await serve(page);
    await page.goto("/");
    await page.getByRole("button", { name: "Français" }).click();
    expect(await overflow(page), "creation").toBeLessThanOrEqual(0);
    await page.getByLabel("Pseudo").fill("WWWWWWWWWWWWWWWWWWWW");
    await page.getByRole("button", { name: "Entrer sur le terrain" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("WWWWWWWWWWWWWWWWWWWW a signé !");
    expect(await overflow(page), "contract").toBeLessThanOrEqual(0);
    await page.getByRole("link", { name: "Courir sur la pelouse" }).click();
    await page.getByRole("link", { name: "Joueur", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("WWWWWWWWWWWWWWWWWWWW");
    expect(await overflow(page), "home").toBeLessThanOrEqual(0);
    await page.getByRole("link", { name: "Vestiaire" }).click();
    await page.getByRole("link", { name: "Apparence", exact: true }).click();
    await expect(page.getByRole("button", { name: "Enregistrer" })).toBeVisible();
    expect(await overflow(page), "dressing room").toBeLessThanOrEqual(0);
  });
}
