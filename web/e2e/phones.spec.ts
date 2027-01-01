/** Every screen on phones and tablets: nothing wider than the screen, nothing too small for a thumb. */
import { expect, test, type Page } from "@playwright/test";
import type { Profile } from "../../server/src/api.ts";
import { ITEMS } from "../../server/src/content/items.ts";
import { card, joined, SQUIRRELS, visited } from "../test/helpers/clubs.ts";
import { OVER } from "../test/helpers/match.ts";
import { SHOP } from "../test/helpers/progress.ts";
import { CLUB_RANKING, LEAGUE, PLAYERS } from "../test/helpers/rankings.ts";
import { serveProgress } from "./progress.ts";

const SCREENS = {
  "small phone": { width: 320, height: 568 },
  "phone": { width: 390, height: 664 },
  "phone on its side": { width: 664, height: 320 },
  "tablet": { width: 768, height: 1024 },
};
const VISITOR = ["/", "/login", "/forgot", "/reset", "/confirm", "/legal", "/privacy", "/nowhere"];
const PLAYER = [
  "/", "/training", "/jobs", "/shop", "/snacks", "/physio", "/wardrobe", "/look", "/sign-up", "/settings", "/hired",
  "/club", "/clubs", "/clubs/50", "/clubs/new", "/match/7", "/rankings", "/rankings/season", "/rankings/clubs", "/leagues/2/1", "/players/Ada",
];
const THUMB = 44;

const look = { skin: 0, head: 0, eyes: 0, nose: 0, mouth: 0, ears: 0, hair: 0, hairColor: 0, facialHair: 0 };
const outfit = { head: "horned-helmet", boots: "jet-boots" };
const own = { ...SQUIRRELS, id: 1 };
const player = { nickname: "Zoé", position: "forward", look, outfit, club: own };
const ada: Profile = {
  nickname: "Ada", position: "defender", look, outfit: {}, club: SQUIRRELS, talent: 1234, rank: 57, level: 4,
  trophies: [{ season: 3, kind: "podium", rank: 2, club: null }, { season: 1, kind: "promoted", rank: null, club: card("nap") }],
};
const president = joined(own, "president");

async function serveAll(page: Page, known: boolean) {
  await page.route("**/api/me", (route) => route.fulfill({ json: known ? { player, account: "permanent", email: "zoe@example.org" } : { player: null, account: "none" } }));
  await serveProgress(page, { coins: 5000 });
  const answers: [address: RegExp, body: object][] = [
    [/\/api\/shop$/, { ...SHOP, owned: Object.keys(ITEMS).map((item) => ({ item, worn: Object.values(outfit).includes(item) })) }],
    [/\/api\/clubs(\?.*)?$/, { clubs: [SQUIRRELS], gameRun: [card("nap", 7), card("mud", 8)] }],
    [/\/api\/clubs\/1$/, { ...president, inside: { ...president.inside!, requests: [{ id: 90, nickname: "Bo", position: "goalkeeper", talent: 99 }] } }],
    [/\/api\/clubs\/50$/, visited(SQUIRRELS)],
    [/\/api\/matches\/7$/, OVER],
    [/\/api\/rankings\/players\?/, PLAYERS],
    [/\/api\/rankings\/clubs/, CLUB_RANKING],
    [/\/api\/leagues\/2\/1$/, LEAGUE],
    [/\/api\/players\/Ada$/, ada],
  ];
  for (const [address, json] of answers) await page.route(address, (route) => route.fulfill({ json }));
}

async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByRole("heading").first()).toBeVisible();
  await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
}

/** What is wider than the screen, when the page scrolls sideways. */
const tooWide = (page: Page) => page.evaluate(() => {
  const { scrollWidth, clientWidth } = document.documentElement;
  if (scrollWidth <= clientWidth) return [];
  const names = [...document.querySelectorAll("body *")].filter((element) => element.getBoundingClientRect().right > clientWidth + 0.5)
    .map((element) => `${element.tagName}.${element.getAttribute("class")} ${Math.round(element.getBoundingClientRect().right - clientWidth)}`);
  return [`${scrollWidth - clientWidth} px`, ...names.slice(0, 5)];
});

/** Words that their own box cuts on the right. */
const cut = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLElement>("main *, header *")]
  .filter((element) => ["hidden", "clip"].includes(getComputedStyle(element).overflowX) && !element.closest(".unseen"))
  .flatMap((box) => [...box.querySelectorAll<HTMLElement>("*")]
    .filter((word) => !word.closest("svg, .unseen") && word.textContent !== "" && word.getBoundingClientRect().right > box.getBoundingClientRect().right + 0.5)
    .map((word) => `"${word.textContent.slice(0, 30)}" in ${box.tagName}.${box.className}`)));

/** What a thumb would miss: smaller than it, and too close to something else. */
const missed = (page: Page) => page.evaluate((thumb) => {
  const all = [...document.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, summary, label:has(input)")]
    .filter((element) => !element.closest("label") || element.matches("label"))
    .map((element) => ({ element, box: element.getBoundingClientRect() }))
    .filter(({ box }) => box.width > 0 && box.height > 0);
  const fixed = (element: Element) => element.closest(".bottom") !== null;
  return all.filter(({ element, box }) => {
    // Eight pictures in a row, as in the original game: as large as the smallest phone allows.
    const least = element.matches(".tabs a, .slots a") ? 33 : thumb - 0.5;
    if (box.width >= least && box.height >= least) return false;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    const [halfWidth, halfHeight] = [Math.max(box.width, thumb) / 2, Math.max(box.height, thumb) / 2];
    return all.some(({ element: other, box: near }) => other !== element && fixed(other) === fixed(element)
      && !other.contains(element) && !element.contains(other)
      && near.left < x + halfWidth - 0.5 && near.right > x - halfWidth + 0.5 && near.top < y + halfHeight - 0.5 && near.bottom > y - halfHeight + 0.5);
  }).map(({ element, box }) => `${element.tagName} "${(element.getAttribute("aria-label") ?? element.textContent).slice(0, 30)}" ${Math.round(box.width)}x${Math.round(box.height)}`);
}, THUMB);

test.describe.configure({ mode: "parallel" });
test.use({ locale: "fr-FR", hasTouch: true });

for (const [name, viewport] of Object.entries(SCREENS)) {
  for (const [who, paths] of [["a visitor", VISITOR], ["a player", PLAYER]] as const) {
    test(`${name}: every screen of ${who} fits, with buttons for thumbs`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await serveAll(page, who === "a player");
      for (const path of paths) {
        await open(page, path);
        expect.soft(await tooWide(page), path).toEqual([]);
        expect.soft(await missed(page), path).toEqual([]);
      }
    });
  }
}

for (const [who, paths] of [["a visitor", VISITOR], ["a player", PLAYER]] as const) {
  test(`text twice as big still fits for ${who}`, async ({ page }) => {
    await page.setViewportSize(SCREENS.phone);
    await serveAll(page, who === "a player");
    for (const path of paths) {
      await open(page, path);
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
      });
      expect.soft(await tooWide(page), path).toEqual([]);
      expect.soft(await cut(page), path).toEqual([]);
    }
  });
}

/** The height left on a phone by its keyboard. */
const TYPING = { width: 390, height: 330 };

test("the field being filled stays in sight above the keyboard", async ({ page }) => {
  await serveAll(page, false);
  const fields = async (path: string) => {
    await page.setViewportSize(SCREENS.phone);
    await open(page, path);
    await page.setViewportSize(TYPING);
    const all = page.locator("main :is(input:not([type=checkbox], [type=radio]), select)");
    expect(await all.count(), path).toBeGreaterThan(0);
    for (const field of await all.all()) {
      await field.focus();
      await field.evaluate((element) => element.scrollIntoView({ block: "nearest" }));
      const covered = await field.evaluate((element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        const top = document.elementFromPoint(x + width / 2, y + height / 2);
        return top === element ? null : `${element.id || element.tagName} under ${top?.tagName}.${top?.getAttribute("class")}`;
      });
      expect.soft(covered, path).toBeNull();
    }
  };
  for (const path of ["/", "/login", "/forgot"]) await fields(path);
  await serveAll(page, true);
  for (const path of ["/sign-up", "/club", "/clubs", "/clubs/new"]) await fields(path);
});

test("the game can be put on the home screen", async ({ page }) => {
  await serveAll(page, false);
  await open(page, "/");
  const manifest = await page.evaluate(async () => (await fetch(document.querySelector<HTMLLinkElement>("link[rel=manifest]")!.href)).json());
  expect(manifest).toMatchObject({ name: "Stadium Legends", start_url: "/", display: "standalone" });
  const touch = await page.locator("link[rel=apple-touch-icon]").getAttribute("href");
  const icons: { src: string; sizes: string; purpose?: string }[] = [...manifest.icons, { src: touch!, sizes: "180x180" }];
  expect(icons.map(({ sizes, purpose }) => [sizes, purpose ?? "any"])).toEqual([["192x192", "any"], ["512x512", "any"], ["512x512", "maskable"], ["180x180", "any"]]);
  for (const { src, sizes } of icons) {
    const size = await page.evaluate(async (address) => {
      const image = new Image();
      image.src = address;
      await image.decode();
      return `${image.naturalWidth}x${image.naturalHeight}`;
    }, src);
    expect(size, src).toBe(sizes);
  }
});
