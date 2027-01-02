/** An item dropped on the player is bought, and eaten or worn. Only a real browser can tell what lies under the pointer. */
import { expect, test, type Page } from "@playwright/test";
import { PROGRESS, SHOP } from "../test/helpers/progress.ts";
import { serveProgress } from "./progress.ts";
import { open, serveAll } from "./screens.ts";

async function serve(page: Page, coins: number) {
  const sent: object[] = [];
  await serveAll(page, true);
  await serveProgress(page, { coins, stars: 9 });
  const shop = { ...SHOP, items: SHOP.items.with(7, "wire-halo"), drinks: [{ id: "triple-coffee", until: "2027-01-05T12:00:00.000Z" }] };
  await page.route("**/api/shop", (route) => route.fulfill({ json: shop }));
  await page.route("**/api/shop/*", (route) => {
    sent.push(route.request().postDataJSON());
    return route.fulfill({ json: { shop, progress: { ...PROGRESS, coins, stars: 9 } } });
  });
  return sent;
}

async function pull(page: Page, name: string, to: string) {
  const middle = async (selector: string) => {
    const { x, y, width, height } = (await page.locator(selector).first().boundingBox())!;
    return [x + width / 2, y + height / 2] as const;
  };
  await page.mouse.move(...await middle(`.shelves button[aria-label="${name}"]`));
  await page.mouse.down();
  await page.mouse.move(...await middle(to), { steps: 5 });
  await expect(page.locator(".dragged")).toBeVisible();
  await page.mouse.up();
  await expect(page.locator(".dragged")).toHaveCount(0);
}

for (const [width, height] of [[390, 664], [1366, 650]] as const) {
  test(`in ${width} px, an item dropped on the player is bought`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const sent = await serve(page, 500);
    await open(page, "/shop");
    await pull(page, "Bin bag", ".counter");
    await expect(page.locator(".bubble:not([inert])")).toHaveCount(0);
    expect(sent).toEqual([]);
    await pull(page, "Bin bag", ".player-sheet .likeness");
    await expect.poll(() => sent).toEqual([{ item: "bin-bag" }]);
    // A legendary one still asks twice.
    await pull(page, "Halo on a wire", ".player-sheet .bars");
    await expect(page.getByRole("button", { name: "Give 8 stars" })).toBeVisible();
    await open(page, "/snacks");
    await pull(page, "Cold chips", ".player-sheet .likeness");
    await expect.poll(() => sent.slice(1)).toEqual([{ food: "cold-chips" }]);
    // This drink would replace another.
    await pull(page, "Shaken soda", ".player-sheet .likeness");
    await expect(page.getByRole("group", { name: "Mix your drinks?" })).toBeVisible();
    expect(sent).toHaveLength(2);
  });
}

for (const hasTouch of [false, true]) test.describe(hasTouch ? "two taps" : "a double click", () => {
  test.use({ hasTouch });
  test("buys an item, and still asks for a legendary one or another drink", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 664 });
    const sent = await serve(page, 500);
    const twice = async (name: string) => {
      const item = page.locator(`.shelves button[aria-label="${name}"]`);
      if (!hasTouch) return item.dblclick();
      await item.tap();
      await item.tap();
    };
    await open(page, "/shop");
    await twice("Bin bag");
    await expect.poll(() => sent).toEqual([{ item: "bin-bag" }]);
    await twice("Halo on a wire");
    await expect(page.getByRole("button", { name: "Give 8 stars" })).toBeVisible();
    await open(page, "/snacks");
    await twice("Cold chips");
    await expect.poll(() => sent.slice(1)).toEqual([{ food: "cold-chips" }]);
    await expect(page.locator(".bubble:not([inert])")).toHaveCount(0);
    await twice("Shaken soda");
    await expect(page.getByRole("group", { name: "Mix your drinks?" })).toBeVisible();
    expect(sent).toHaveLength(2);
  });
});

test("an item too expensive says what is missing", async ({ page }) => {
  const sent = await serve(page, 5);
  await open(page, "/shop");
  await pull(page, "Bin bag", ".player-sheet .likeness");
  await expect(page.getByText("145 coins short")).toBeVisible();
  expect(sent).toEqual([]);
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });
  // The only engine whose fingers can be driven.
  test.skip(({ browserName }) => browserName !== "chromium");
  for (const [width, height] of [[360, 560], [390, 664]] as const) {
    test(`on a phone of ${width} px, an item is held above the finger and dropped on the player`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      const sent = await serve(page, 500);
      const session = await page.context().newCDPSession(page);
      const touch = (type: "touchStart" | "touchMove" | "touchEnd", ...touchPoints: { x: number; y: number }[]) => session.send("Input.dispatchTouchEvent", { type, touchPoints });
      for (const [path, name, body] of [["/shop", "Supporter's scarf", { item: "fan-scarf" }], ["/snacks", "Cold chips", { food: "cold-chips" }]] as const) {
        await open(page, path);
        // A tap shows what it is, and a tap on its name puts it back.
        const item = page.locator(`.shelves button[aria-label="${name}"]`);
        await item.tap();
        await expect(page.locator(".bubble:not([inert])")).toBeInViewport({ ratio: 1 });
        await page.locator(".bubble h3").tap();
        await expect(page.locator(".bubble")).toHaveCount(0);
        const from = (await item.boundingBox())!;
        const sheet = (await page.locator(".player-sheet").boundingBox())!;
        const x = from.x + from.width / 2;
        await touch("touchStart", { x, y: from.y + from.height / 2 });
        // The finger itself stays below the sheet: the item is already on it.
        const y = sheet.y + sheet.height + 20;
        await touch("touchMove", { x, y: y + 30 });
        await touch("touchMove", { x, y });
        const middle = () => page.locator(".dragged.over").evaluate((held) => held.getBoundingClientRect().y + held.getBoundingClientRect().height / 2);
        await expect.poll(middle).toBeLessThan(y - 40);
        await touch("touchEnd");
        await expect.poll(() => sent.at(-1)).toEqual(body);
      }
      expect(sent).toHaveLength(2);
    });
  }
});
