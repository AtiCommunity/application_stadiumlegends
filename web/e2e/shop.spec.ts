import { expect, test } from "@playwright/test";
import { ITEMS } from "../../server/src/content/items.ts";
import { card } from "../test/helpers/clubs.ts";
import { SHOP } from "../test/helpers/progress.ts";
import { serveProgress } from "./progress.ts";

test.use({ locale: "fr-FR" });

const look = { skin: 0, head: 0, eyes: 0, nose: 0, mouth: 0, ears: 0, hair: 0, hairColor: 0, facialHair: 0 };
const outfit = { head: "horned-helmet", boots: "jet-boots" };
const player = { nickname: "Zoé", position: "goalkeeper", look, nationality: "FR", number: 9, passingStyle: "mixed", tacklingStyle: "normal", outfit, club: card("nap") };
const owned = Object.keys(ITEMS).map((item) => ({ item, worn: Object.values(outfit).includes(item) }));

for (const width of [320, 390, 768, 1280]) {
  test(`the shop, the snack bar and the wardrobe fit in ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.route("**/api/me", (route) => route.fulfill({ json: { player, account: "guest" } }));
    await serveProgress(page, { coins: 5, popularity: { level: 10, points: 1100, next: 1380 } });
    const shop = { ...SHOP, owned, drinks: ["triple-coffee", "golden-smoothie", "tornado-shake"].map((id) => ({ id, until: "2027-01-05T12:00:00.000Z" })) };
    await page.route("**/api/shop", (route) => route.fulfill({ json: { ...shop, owned: [] } }));
    const fits = async (state: string) =>
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), state).toBeLessThanOrEqual(0);
    await page.goto("/shop");
    await page.getByRole("button", { name: "Sac poubelle" }).click();
    await expect(page.getByRole("heading", { name: "Sac poubelle" })).toBeVisible();
    await fits("shop");
    await page.getByRole("navigation").getByRole("link", { name: "Buvette" }).click();
    await page.getByRole("button", { name: "Sirop turbo" }).click();
    await expect(page.getByRole("heading", { name: "Sirop turbo" })).toBeVisible();
    await fits("snack bar");
    await page.route("**/api/shop", (route) => route.fulfill({ json: shop }));
    await page.getByRole("navigation").getByRole("link", { name: "Joueur" }).click();
    await page.getByRole("button", { name: "Casier" }).click();
    await page.getByRole("button", { name: "Arbitre de poche" }).click();
    await expect(page.getByRole("heading", { name: "Arbitre de poche" })).toBeVisible();
    await fits("wardrobe");
    await page.getByRole("button", { name: /^Revendre/ }).click();
    const sale = page.getByText(/^Arbitre de poche : 129 pièces/);
    await expect(sale).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("button", { name: "Vendre la légende" })).toBeInViewport({ ratio: 1 });
    await fits("sale of a legendary item");
    await page.getByRole("button", { name: "Annuler" }).click();
    await expect(sale).toBeHidden();
    // The buttons of the bar stay apart from each other.
    const links = await page.locator(".tabs a").evaluateAll((all) => all.map((link) => link.getBoundingClientRect()).map(({ left, right }) => [left, right]));
    for (const [index, [left]] of links.entries()) if (index > 0) expect(left!).toBeGreaterThanOrEqual(links[index - 1]![1]!);
  });
}
