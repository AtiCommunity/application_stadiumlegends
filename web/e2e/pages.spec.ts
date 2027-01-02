/** On a phone held upright, a screen is a page: its scene first, whole and uncovered, then what scrolls below it. */
import { expect, test } from "@playwright/test";
import { MATCH } from "../test/helpers/match.ts";
import { PROGRESS, SHOP } from "../test/helpers/progress.ts";
import { serveProgress } from "./progress.ts";
import { open, PAGED, serveAll } from "./screens.ts";

test.use({ locale: "fr-FR", hasTouch: true });

const PHONES = [[320, 568], [360, 560], [390, 664], [430, 800]] as const;

const SCENE = ".stage-front, .stage > .cast";
/** Places with one thing to press, which stays within reach of the thumb. */
const MAIN: Record<string, true> = { "/training": true, "/jobs": true, "/physio": true };
/** Those that open on a player, whose skills come next. */
const SHEET: Record<string, true> = { "/": true, "/players/Ada": true, "/characters/8/2": true };

for (const [width, height] of PHONES) {
  test(`${width} px: each page opens on its scene, with nothing over it, and scrolls to its end`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await serveAll(page, true);
    for (const path of PAGED) {
      await open(page, path);
      const scene = page.locator(SCENE).first();
      await expect.soft(scene, path).toBeInViewport({ ratio: 0.98 });
      const box = (await scene.boundingBox())!;
      expect.soft(box.width, `${path}: from edge to edge`).toBeGreaterThan(width - 2);
      expect.soft(box.height, path).toBeGreaterThan(width * 0.5);
      // What is pressed stands below it, and the first of it is already in sight.
      const over = await page.evaluate((selector) => {
        const { bottom } = document.querySelector(selector)!.getBoundingClientRect();
        return [...document.querySelectorAll("main :is(button, a):not(.change-looks)")].filter((element) => element.getBoundingClientRect().height > 0 && element.getBoundingClientRect().top < bottom - 1).length;
      }, SCENE);
      expect.soft(over, `${path}: buttons over the scene`).toBe(0);
      const first = page.locator(path in MAIN ? "main .sheet > .button" : path in SHEET ? ".name-plate" : ".folders button").first();
      if (!(path in MAIN) || height > 600) await expect.soft(first, path).toBeInViewport({ ratio: 1 });
      await page.locator("main").evaluate((main) => main.scrollTo(0, main.scrollHeight));
      // The folders or the button follow, and so does the bar at the bottom.
      if (!(path in SHEET)) await expect.soft(first, `${path} at its end`).toBeInViewport({ ratio: 1 });
      await expect.soft(page.locator(".tabs"), `${path} at its end`).toBeInViewport({ ratio: 1 });
    }
  });
}

for (const [width, height] of PHONES) {
  test(`${width} px: what is pressed in a shop shows its button at once, and twice buys it`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await serveAll(page, true);
    const sent: object[] = [];
    await page.route("**/api/shop/*", (route) => {
      sent.push(route.request().postDataJSON());
      return route.fulfill({ json: { shop: SHOP, progress: PROGRESS } });
    });
    for (const [path, buy] of [["/shop", "Acheter"], ["/snacks", /^(Manger|Boire)$/]] as const) {
      await open(page, path);
      for (const item of await page.locator(".cards > ul > li > button").all()) {
        await item.tap();
        await expect.soft(page.getByRole("button", { name: buy }), path).toBeInViewport({ ratio: 1 });
        await page.locator(".bubble").getByRole("button", { name: "Fermer" }).tap();
        await expect(page.locator(".bubble")).toHaveCount(0);
      }
      await page.getByRole("button", { name: "Mon joueur" }).tap();
      await expect(page.locator(".bars li")).toHaveCount(5);
      await expect(page.locator(".slots button")).toHaveCount(8);
    }
    expect(sent).toEqual([]);
    // Low on the screen, where its sheet comes up.
    await open(page, "/shop");
    const card = page.locator(".cards > ul > li > button").nth(2);
    await card.evaluate((element) => element.scrollIntoView({ block: "end" }));
    const box = (await card.boundingBox())!;
    for (let taps = 0; taps < 2; taps++) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await expect.poll(() => sent).toHaveLength(1);
  });
}

for (const [width, height] of PHONES) {
  test(`${width} px: the first screen shows the player large, and keeps them in sight while they change`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await serveAll(page, false);
    await open(page, "/");
    const player = page.locator(".studio .character");
    await expect(player).toBeInViewport({ ratio: 0.99 });
    expect((await player.boundingBox())!.height).toBeGreaterThan(200);
    // The four positions and the die leave the player whole, and what the position needs is said below.
    const box = (await player.boundingBox())!;
    for (const button of await page.locator(".roles label, .surprise").all()) {
      const over = (await button.boundingBox())!;
      expect.soft(over.x + over.width <= box.x + 1 || over.x >= box.x + box.width - 1).toBe(true);
    }
    await expect(page.locator(".position-sheet li")).toHaveCount(5);
    const change = page.locator(".features button").last();
    await change.scrollIntoViewIfNeeded();
    await change.click();
    await expect(player).toBeInViewport({ ratio: 0.99 });
    await page.getByRole("button", { name: "Entrer sur le terrain" }).scrollIntoViewIfNeeded();
    await expect(page.getByLabel("Pseudo")).toBeInViewport({ ratio: 1 });
  });
}

for (const [width, height] of PHONES) {
  test(`${width} px: the locker shows one sort of gear at a time, and what can be done with an item`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await serveAll(page, true);
    await open(page, "/wardrobe");
    const locker = page.getByRole("dialog", { name: "Casier" });
    const cards = locker.locator(".cards > ul > li > button");
    const all = await cards.count();
    await locker.evaluate((window_) => window_.scrollTo(0, window_.scrollHeight));
    const shoes = locker.getByRole("button", { name: "Chaussures", exact: true });
    await shoes.scrollIntoViewIfNeeded();
    await shoes.tap();
    expect(await cards.count()).toBeLessThan(all / 3);
    // From the first one, below the sorts.
    await expect(cards.first()).toBeInViewport({ ratio: 1 });
    await cards.last().tap();
    for (const name of [/^Revendre/, /^(Porter|Enlever)/]) await expect(locker.getByRole("button", { name })).toBeInViewport({ ratio: 1 });
    await locker.getByRole("button", { name: "Fermer" }).tap();
    await expect(locker.locator(".bubble")).toHaveCount(0);
  });
}

for (const [width, height] of PHONES) {
  test(`${width} px: the folder that is open is in sight, and the match stays above what is told`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await serveAll(page, true);
    for (const path of ["/rankings", "/rankings/season", "/rankings/nation", "/rankings/clubs", "/leagues/2/1"]) {
      await open(page, path);
      await expect.soft(page.locator(".folders [aria-current]"), path).toBeInViewport({ ratio: 1 });
      if (path === "/rankings" && height > 700) expect.soft(await page.locator("main").evaluate((main) => main.scrollTop), "opens on the trophies").toBe(0);
      await page.locator("main").evaluate((main) => main.scrollTo(0, main.scrollHeight));
      await expect.soft(page.locator(".folders [aria-current]"), `${path} at its end`).toBeInViewport({ ratio: 1 });
    }
    await page.route("**/api/matches/7", (route) => route.fulfill({ json: { ...MATCH, nextAt: null } }));
    await open(page, "/match/7");
    await page.locator("main").evaluate((main) => main.scrollTo(0, main.scrollHeight));
    await expect(page.locator(".stage-view")).toBeInViewport({ ratio: 0.97 });
  });
}

for (const [width, height] of PHONES) {
  test(`${width} px: the clerk shows their whole face, and the board of the coach scrolls to its last word`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await serveAll(page, true);
    await open(page, "/jobs");
    const face = (await page.locator(".cast > .portrait").boundingBox())!;
    const desk = (await page.locator(".cast .desk").boundingBox())!;
    expect((desk.y - face.y) / face.height).toBeGreaterThan(0.75);
    await open(page, "/club");
    await page.locator(".ground").getByRole("button", { name: "Composition" }).click();
    await page.locator("main").evaluate((main) => main.scrollTo(0, main.scrollHeight));
    await expect(page.locator(".tactics > .hint").last()).toBeInViewport({ ratio: 0.99 });
  });
}

for (const [width, height] of [[320, 568], [390, 664], [844, 390], [1366, 650]] as const) {
  test(`${width}x${height}: who plays where can be read and changed in the line-up`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await serveAll(page, true);
    await open(page, "/club");
    await page.getByRole("button", { name: /Composition/ }).first().click();
    await page.getByRole("button", { name: "Changer" }).click();
    const names = page.locator(".field-board .pick");
    await expect(names).toHaveCount(11);
    expect(await names.evaluateAll((all) => all.filter((name) => name.scrollWidth > name.clientWidth + 1).map(({ textContent }) => textContent))).toEqual([]);
    await page.locator(".field-board select").last().selectOption({ index: 1 });
    await expect(names.last()).not.toHaveText("Assistant");
    await page.locator(".field-board select").last().selectOption("");
    await expect(names.last()).toHaveText("Assistant");
  });
}

for (const [width, height] of [[360, 640], [390, 664], [430, 800]] as const) {
  test(`${width} px: what an activity costs is in sight above its button, and so is what keeps it from starting`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await serveAll(page, true);
    await serveProgress(page, { energy: 3 });
    for (const path of ["/training", "/jobs", "/physio"]) {
      await open(page, path);
      const button = (await page.locator(".place .sheet > .button").boundingBox())!;
      for (const line of await page.locator(path === "/training" ? ".place .sheet :is(.fact, .obstacle)" : ".place .sheet .fact").all()) {
        const box = (await line.boundingBox())!;
        expect.soft(box.y + box.height, `${path}: ${await line.textContent()}`).toBeLessThanOrEqual(button.y + 1);
      }
    }
  });
}

for (const [width, height] of [[320, 568], [390, 664], [844, 390], [820, 1106], [1366, 650]] as const) {
  test(`${width}x${height}: the player stands whole beside the clubs, the foundation of one and the settings`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await serveAll(page, true);
    for (const [path, crests] of [["/clubs", 2], ["/clubs/new", 1], ["/settings", 0]] as const) {
      await open(page, path);
      await expect.soft(page.locator(".side-scene .character"), path).toBeInViewport({ ratio: 0.99 });
      await expect.soft(page.locator(".side-scene .banner"), path).toHaveCount(crests);
      await expect.soft(page.locator("main h1"), path).toBeInViewport({ ratio: 0.99 });
      const scene = (await page.locator(".side-scene").boundingBox())!;
      const title = (await page.locator("main h1").boundingBox())!;
      expect.soft(scene.y + scene.height <= title.y + 1 || scene.x + scene.width <= title.x + 1, `${path}: nothing over the scene`).toBe(true);
    }
  });
}
