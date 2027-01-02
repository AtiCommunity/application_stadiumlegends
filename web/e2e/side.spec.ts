/** A phone on its side is very low: what each screen and window is about is whole at once, without scrolling. */
import { expect, test } from "@playwright/test";
import { MATCH } from "../test/helpers/match.ts";
import { open, serveAll } from "./screens.ts";

test.use({ locale: "fr-FR", hasTouch: true });

for (const [width, height] of [[664, 320], [844, 340], [932, 380]] as const) {
  test(`${width}x${height}: people, scenes and main buttons are in sight`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await serveAll(page, true);
    const whole = (selector: string, state = selector) => expect.soft(page.locator(selector).first(), state).toBeInViewport({ ratio: 0.99 });
    const still = async (state: string) =>
      expect.soft(await page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight), state).toBeLessThanOrEqual(0);

    for (const [path, name] of [["/training", "S'entraîner"], ["/jobs", "Prendre ce boulot"], ["/physio", "S'allonger"]] as const) {
      await open(page, path);
      await expect.soft(page.getByRole("button", { name, exact: true }), path).toBeInViewport({ ratio: 1 });
      // The button is not held above the text that it would hide.
      await expect.soft(page.locator(".sheet dl"), path).toBeInViewport({ ratio: 1 });
      const facts = (await page.locator(".sheet dl").boundingBox())!;
      const button = (await page.locator(".sheet > .button").boundingBox())!;
      expect.soft(facts.y + facts.height, `${path}: facts above the button`).toBeLessThanOrEqual(button.y + 1);
    }

    await open(page, "/wardrobe");
    await whole("dialog .player-sheet .scene", "the player next to the locker");
    await expect.soft(page.locator("dialog .item-sheet .button").last()).toBeInViewport({ ratio: 1 });
    await open(page, "/look");
    await whole("dialog .character", "the player being drawn");
    await expect.soft(page.getByRole("button", { name: "Enregistrer" })).toBeInViewport({ ratio: 1 });

    await open(page, "/club");
    await whole(".ground", "the ground of the club");
    await still("the club");
    await page.locator(".ground").getByRole("button", { name: "Composition" }).click();
    await whole(".field-board", "the line-up");
    await still("the line-up");
    await page.getByRole("button", { name: "Fermer" }).click();
    await page.locator(".ground").getByRole("button", { name: "Maillot" }).click();
    await whole(".shirt-maker .character", "the player in the new shirt");
    await expect.soft(page.locator(".shirt-maker .features li").last()).toBeInViewport({ ratio: 1 });

    for (const path of ["/rankings", "/rankings/nation", "/leagues/2/1"]) {
      await open(page, path);
      await still(path);
      await whole(".lens", path);
      expect.soft((await page.locator(".long").boundingBox())!.height, `${path}: room for the rows`).toBeGreaterThan(150);
    }

    await page.route("**/api/matches/7", (route) => route.fulfill({ json: { ...MATCH, nextAt: null } }));
    await open(page, "/match/7");
    await whole(".stage-view", "the match");
    await whole(".match-controls", "the buttons of the match");
    expect.soft((await page.locator(".stage-view").boundingBox())!.height).toBeGreaterThan(160);
    // It has the whole width, and what is told about it is below: one sees that there is more, and the page goes down to it.
    const [scene, main] = [(await page.locator(".match-scene").boundingBox())!, (await page.locator("main").boundingBox())!];
    expect.soft(scene.width, "the match has the whole width").toBeGreaterThan(main.width - 32);
    await expect.soft(page.locator("main.match > .folders")).toBeInViewport();
    await page.locator("main").evaluate((element) => element.scrollTo(0, element.scrollHeight));
    await expect.soft(page.locator(".commentary li").last()).toBeInViewport({ ratio: 0.99 });
    await still("the match");
  });
}

for (const [width, height] of [[664, 320], [844, 340]] as const) {
  test(`${width}x${height}: a new player is seen whole while every choice is made`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await serveAll(page, false);
    await open(page, "/");
    for (const choice of [page.locator(".studio .features button").first(), page.getByLabel("Pseudo"), page.getByRole("button", { name: "Entrer sur le terrain" })]) {
      await choice.scrollIntoViewIfNeeded();
      await expect.soft(choice).toBeInViewport({ ratio: 0.99 });
      await expect.soft(page.locator(".studio .character")).toBeInViewport({ ratio: 0.99 });
    }
    await serveAll(page, true);
    await open(page, "/hired");
    await expect.soft(page.locator(".hired .character")).toBeInViewport({ ratio: 0.99 });
    await expect.soft(page.getByRole("link", { name: "Courir sur la pelouse" })).toBeInViewport({ ratio: 0.99 });
  });
}

for (const [width, height] of [[664, 320], [844, 390]] as const) {
  test(`${width}x${height}: the country of a ranking can be read, and a letter keeps its button in sight`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await serveAll(page, true);
    await open(page, "/rankings/nation");
    expect((await page.locator(".rankings .country select").boundingBox())!.width).toBeGreaterThan(90);
    await open(page, "/mail");
    await page.getByRole("button", { name: "Écrire" }).click();
    await expect(page.getByRole("button", { name: "Envoyer" })).toBeInViewport({ ratio: 1 });
    expect((await page.getByPlaceholder("Ta lettre").boundingBox())!.height).toBeGreaterThan(60);
  });
}

for (const [width, height] of [[568, 320], [667, 331], [844, 390]] as const) {
  test(`${width}x${height}: the face of a seller stands whole between the shelves`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await serveAll(page, true);
    for (const path of ["/shop", "/snacks"]) {
      await open(page, path);
      const goods = await page.locator(".with-seller li > button").evaluateAll((all) => all.map((one) => one.getBoundingClientRect()).map(({ left, right }) => ({ left, right })));
      const middle = (await page.locator(".with-seller").boundingBox())!;
      const center = middle.x + middle.width / 2;
      const gap = Math.min(...goods.map(({ left }) => left).filter((x) => x > center)) - Math.max(...goods.map(({ right }) => right).filter((x) => x < center));
      expect.soft(gap, path).toBeGreaterThan(middle.height * 0.36);
    }
  });
}
