/** The game is one picture: no screen of a player is higher than the window. On a phone, those that scroll below their scene are in pages.spec.ts. */
import { expect, test, type Page } from "@playwright/test";
import { card } from "../test/helpers/clubs.ts";
import { MATCH, OVER } from "../test/helpers/match.ts";
import { SHOP } from "../test/helpers/progress.ts";
import { PLAYERS } from "../test/helpers/rankings.ts";
import { serveProgress } from "./progress.ts";
import { open, PAGED, PLAYER, serveAll } from "./screens.ts";

/** What is left of the screen of a phone and of a laptop, between the bars of the browser. */
const WINDOWS = { "phone": { width: 390, height: 664 }, "laptop": { width: 1366, height: 650 } };

/** Pixels out of sight in the page, then in the screen between the bars. */
const hidden = (page: Page) => page.evaluate(() =>
  [document.documentElement, document.querySelector("main")!].map(({ scrollHeight, clientHeight }) => scrollHeight - clientHeight));

test.use({ locale: "fr-FR" });

for (const [name, viewport] of Object.entries(WINDOWS)) {
  test(`${name}: every screen of a player fits in the window`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await serveAll(page, true);
    for (const path of PLAYER) {
      await open(page, path);
      // On a phone these scroll, and so does the screen behind a window.
      const scrolls = viewport.width < 560 && ([...PAGED, "/wardrobe", "/look", "/match/7", "/mail", "/gifts", "/sign-up", "/settings", "/clubs", "/clubs/new"].includes(path) || /^\/(rankings|leagues)/.test(path));
      if (!scrolls) expect.soft(await hidden(page), path).toEqual([0, 0]);
      for (const window_ of await page.getByRole("dialog").all()) {
        if (path !== "/wardrobe" || !scrolls) expect.soft(await window_.evaluate(({ scrollHeight, clientHeight }) => scrollHeight - clientHeight), `window of ${path}`).toBe(0);
      }
    }
    const scrolls = viewport.width < 560;
    await page.route("**/api/matches/7", (route) => route.fulfill({ json: { ...MATCH, nextAt: null } }));
    await open(page, "/match/7");
    await expect(page.locator(".match-stage")).toBeVisible();
    if (!scrolls) expect.soft(await hidden(page), "live match").toEqual([0, 0]);
    expect.soft((await page.locator(".stage-view").boundingBox())!.height, "the scene comes first").toBeGreaterThan(125);

    await page.route("**/api/matches/8", (route) => route.fulfill({ json: { ...OVER, id: 8 } }));
    await open(page, "/match/8");
    const again = page.getByRole("button", { name: "Revoir le match" });
    await expect(again).toBeVisible();
    if (!scrolls) expect.soft(await hidden(page), "finished match").toEqual([0, 0]);
    await expect.soft(page.getByText("Occasions converties"), "the figures of the recap").toBeInViewport({ ratio: 1 });
    if (!scrolls) expect.soft(await page.locator(".recap-figures").evaluate((figures) => figures.getBoundingClientRect().bottom <= document.querySelector(".recap-next")!.getBoundingClientRect().top), "no figure behind the buttons").toBe(true);
    await again.click();
    await expect(page.getByRole("button", { name: "Passer au résultat" })).toBeVisible();
    if (!scrolls) expect.soft(await hidden(page), "replay").toEqual([0, 0]);
    const phone = viewport.width < 560;
    if (!phone) {
      await serveProgress(page, { stars: 9 });
      await page.route("**/api/shop", (route) => route.fulfill({ json: { ...SHOP, items: SHOP.items.with(2, "wire-halo"), owned: [{ item: "flippers", worn: false }] } }));
      await open(page, "/shop");
      await page.getByRole("button", { name: "Auréole sur fil de fer" }).click();
      await page.getByRole("button", { name: "Acheter" }).click();
      await expect(page.getByRole("button", { name: "Donner 8 étoiles" })).toBeVisible();
      expect.soft(await hidden(page), "a legendary item").toEqual([0, 0]);
      // The locker opens above it, and gives it back.
      await page.getByRole("button", { name: "Casier" }).click();
      const locker = page.getByRole("dialog", { name: "Casier" });
      await expect(locker.getByRole("button", { name: /^(Porter|Enlever)/ })).toBeVisible();
      expect.soft(await locker.evaluate(({ scrollHeight, clientHeight }) => scrollHeight - clientHeight), "locker").toBe(0);
      // Away from the skills, which would explain themselves and take the key.
      await page.mouse.move(0, 0);
      await expect(page.getByRole("tooltip")).toHaveCount(0);
      await page.keyboard.press("Escape");
      await expect(locker).toBeHidden();
    }
    await serveAll(page, true);
    await open(page, "/club");
    const folder = page.getByRole("button", { name: "Chat", exact: true });
    if (phone) await folder.click();
    const chat = page.getByRole("region", { name: "Chat du club" });
    // The latest message and the field below it are in sight.
    await expect(chat.getByText("W".repeat(200))).toBeInViewport();
    await expect(chat.getByRole("button", { name: "Envoyer" })).toBeInViewport({ ratio: 1 });
    expect.soft((await chat.getByRole("log").boundingBox())!.height, "room for the messages").toBeGreaterThan(phone ? 300 : 90);
    expect.soft(await chat.evaluate((box) => [box, box.querySelector(".messages")!].map(({ scrollWidth, clientWidth }) => scrollWidth - clientWidth)), "chat").toEqual([0, 0]);
    expect.soft(await chat.evaluate(({ scrollHeight, clientHeight }) => scrollHeight - clientHeight), "chat").toBe(0);
    expect.soft(await hidden(page), "the club with its chat").toEqual([0, 0]);
    // The question is in sight, even about a message that is not the last.
    await chat.getByRole("button", { name: "Signaler ce message" }).nth(6).click();
    await expect(chat.getByRole("button", { name: "Signaler", exact: true })).toBeInViewport({ ratio: 1 });
    if (!phone) {
      await open(page, "/snacks");
      await page.getByRole("button", { name: "Soda secoué" }).click();
      await page.getByRole("button", { name: "Boire" }).click();
      await expect(page.getByRole("button", { name: "Cul sec" })).toBeVisible();
      expect.soft(await hidden(page), "the question before another drink").toEqual([0, 0]);
      // The tallest sheet of an ordinary item: a price and not enough coins.
      await serveProgress(page, { coins: 5 });
      await open(page, "/shop");
      await page.getByRole("button", { name: "Sac poubelle" }).click();
      await expect(page.getByText("Il manque 145 pièces")).toBeVisible();
      expect.soft(await hidden(page), "an item too expensive").toEqual([0, 0]);
    }
    // The notebook at its fullest: an opponent and a last match.
    await serveProgress(page, { match: { id: 7, endsAt: "2027-01-04T12:00:00.000Z", settled: true }, nextMatch: { at: "2027-01-04T13:00:00.000Z", league: true, opponent: card("nap", 7) } });
    await open(page, "/");
    await expect(page.getByRole("link", { name: "Lire le dernier match" })).toBeVisible();
    if (!phone) {
      expect.soft(await hidden(page), "the notebook").toEqual([0, 0]);
      expect.soft(await page.locator(".folio").evaluateAll((leaves) => leaves.map((leaf) => leaf.getBoundingClientRect().bottom <= document.querySelector(".bottom")!.getBoundingClientRect().top)), "both pages above the buttons").toEqual([true, true]);
    }
    // What goes on fills the scene, and so does the question before it is cancelled.
    await serveProgress(page, { activity: { kind: "job", job: "pie-taster", coins: 69, startedAt: "2027-01-04T11:00:00.000Z", endsAt: "2027-01-04T14:00:00.000Z", gains: null } });
    await open(page, "/jobs");
    expect.soft(await hidden(page), "a job going on").toEqual([0, 0]);
    await page.getByRole("button", { name: "Annuler" }).click();
    await expect(page.getByRole("button", { name: "Arrêter quand même" })).toBeVisible();
    expect.soft(await hidden(page), "the question before leaving").toEqual([0, 0]);
    await open(page, "/club");
    await page.locator(".ground").getByRole("button", { name: "Composition" }).click();
    if (!phone) expect.soft(await hidden(page), "the line-up").toEqual([0, 0]);
    await page.getByRole("button", { name: "Fermer" }).click();
    await page.locator(".ground").getByRole("button", { name: "Maillot" }).click();
    expect.soft(await hidden(page), "the shirt").toEqual([0, 0]);
    expect.soft(await page.locator(".shirt-maker").evaluate((panel) => panel.scrollHeight - panel.clientHeight), "the choices of the shirt").toBe(0);
    await page.getByRole("button", { name: "Fermer" }).click();
    await expect(page.locator(".ground")).toBeVisible();
  });
}

for (const [width, height] of [[800, 600], [1100, 870], [1366, 650], [1920, 1080]] as const) {
  test(`${width} px: the player stays in place from the changing room to the shops`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await serveAll(page, true);
    const places = [];
    for (const path of ["/", "/shop", "/snacks"]) {
      await open(page, path);
      await expect(page.locator(".bars li")).toHaveCount(5);
      const parts = [];
      for (const part of [".player-sheet", ".player-sheet .scene", ".bars", ".slots"]) parts.push(await page.locator(part).boundingBox());
      places.push(parts);
    }
    expect(places[0]).toEqual(places[1]);
    expect(places[2]).toEqual(places[1]);
  });
}

for (const [width, height, least] of [[800, 600, 60], [1366, 650, 70]] as const) {
  test(`${width} px: what is worn has a nearly square place in both shops`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await serveAll(page, true);
    for (const path of ["/shop", "/snacks"]) {
      await open(page, path);
      const places = await page.locator(".player-sheet .slots button").all();
      expect.soft(places, path).toHaveLength(8);
      for (const place of places) {
        const box = (await place.boundingBox())!;
        expect.soft(box.height, path).toBeGreaterThanOrEqual(least);
        expect.soft(box.width / box.height, path).toBeGreaterThan(0.75);
        expect.soft(box.width / box.height, path).toBeLessThan(1.35);
      }
      for (const item of await page.locator(".shelves li > button").all()) {
        await item.click();
        expect.soft(await hidden(page), `${path}: the bubble of an item`).toEqual([0, 0]);
        await page.keyboard.press("Escape");
      }
    }
  });
}

test("low phone: the button that starts something is in sight at once", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 560 });
  await serveAll(page, true);
  for (const [path, name] of [["/training", "S'entraîner"], ["/jobs", "Prendre ce boulot"], ["/physio", "S'allonger"]] as const) {
    await open(page, path);
    await expect.soft(page.getByRole("button", { name, exact: true }), path).toBeInViewport({ ratio: 1 });
  }
});

test("small phone: every feature of the looks is in sight, below the player", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await serveAll(page, true);
  await open(page, "/look");
  const looks = page.getByRole("dialog", { name: "Apparence" });
  expect(await looks.evaluate(({ scrollHeight, clientHeight }) => scrollHeight - clientHeight)).toBe(0);
  for (const row of await looks.locator(".features li").all()) await expect(row).toBeInViewport({ ratio: 1 });
});

for (const viewport of [{ width: 360, height: 640 }, { width: 412, height: 760 }, { width: 800, height: 600 }, { width: 920, height: 660 }, { width: 1366, height: 650 }]) {
  test(`${viewport.width} px: the looks fill their window, and nothing covers the positions`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await serveAll(page, true);
    await open(page, "/look");
    const looks = page.getByRole("dialog", { name: "Apparence" });
    expect(await looks.evaluate(({ scrollHeight, clientHeight }) => scrollHeight - clientHeight)).toBe(0);
    const box = (await looks.boundingBox())!;
    const save = (await looks.getByRole("button", { name: "Enregistrer" }).boundingBox())!;
    expect(box.y + box.height - save.y - save.height, "nothing left empty at the bottom").toBeLessThan(30);
    const random = (await looks.getByRole("button", { name: "Au hasard" }).boundingBox())!;
    expect(random.height, "room for a thumb").toBeGreaterThanOrEqual(44);
    for (const role of await looks.locator(".roles label").all()) {
      const { x, width } = (await role.boundingBox())!;
      expect(x + width).toBeLessThanOrEqual(random.x + 1);
    }
    const about = (await looks.locator(".roles label:has(:checked) span").boundingBox())!;
    expect(random.y + random.height, "above what the position is about").toBeLessThanOrEqual(about.y + 1);
  });
}

test("a phone shows one folder of the club at a time, a computer keeps the members next to the ground or the line-up", async ({ page }) => {
  await serveAll(page, true);
  await page.setViewportSize(WINDOWS.phone);
  await open(page, "/club");
  const members = page.getByRole("heading", { name: /^Effectif/ });
  await expect(members).toBeHidden();
  await page.getByRole("button", { name: "Effectif (+1)" }).click();
  await expect(members).toBeVisible();
  await expect(page.locator(".ground")).toBeHidden();
  await page.setViewportSize(WINDOWS.laptop);
  await expect(members).toBeVisible();
  await expect(page.locator(".ground")).toBeVisible();
  await page.locator(".ground").getByRole("button", { name: "Composition" }).click();
  await expect(page.getByRole("heading", { name: "Composition" })).toBeVisible();
  // In place of the ground, as in the original game.
  await expect(page.locator(".ground")).toBeHidden();
  await expect(members).toBeVisible();
  await page.setViewportSize(WINDOWS.phone);
  await expect(members).toBeHidden();
});

test("the posts of the goal stand on both sides of the game on a computer", async ({ page }) => {
  await serveAll(page, true);
  await page.setViewportSize(WINDOWS.laptop);
  await open(page, "/");
  // Drawn outside of the column, they vanish as soon as it cuts what sticks out.
  const { left, right, overflow } = await page.evaluate(() => {
    const root = document.querySelector("#root")!;
    const { left, right } = getComputedStyle(root, "::after");
    return { left: Number.parseFloat(left), right: Number.parseFloat(right), overflow: getComputedStyle(root).overflowX };
  });
  expect(left).toBeLessThan(0);
  expect(right).toBeLessThan(0);
  expect(overflow).toBe("visible");
});

for (const [name, viewport] of Object.entries(WINDOWS)) {
  test(`${name}: a page in the middle of a long ranking stays on its board`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await serveAll(page, true);
    const players = Array.from({ length: 50 }, (_, index) => ({ ...PLAYERS.players[index % 3]!, rank: 51 + index, you: index === 30 }));
    const middle = { ...PLAYERS, from: 51, total: 529, players };
    await page.route("**/api/rankings/players?*", (route) => route.fulfill({ json: middle }));
    await page.route("**/api/rankings/nation*", (route) => route.fulfill({ json: { ...middle, nation: { country: "FR", countries: [{ code: "FR", players: 529 }] } } }));
    for (const path of ["/rankings", "/rankings/season", "/rankings/nation"]) {
      await open(page, path);
      await expect(page.locator(".ranking .you")).toBeInViewport();
      expect.soft(await page.locator(".room").evaluate(({ scrollHeight, clientHeight }) => scrollHeight - clientHeight), path).toBe(0);
      // On a phone the page scrolls, and the other boards stay at hand.
      await expect.soft(viewport.width < 560 ? page.locator(".folders [aria-current]") : page.getByRole("checkbox", { name: "Afficher les personnages du jeu" }), path).toBeInViewport({ ratio: 1 });
    }
  });
}
