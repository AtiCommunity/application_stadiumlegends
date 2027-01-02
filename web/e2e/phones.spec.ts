/** Every screen on phones and tablets: nothing wider than the screen, nothing too small for a thumb. */
import { expect, test, type Page } from "@playwright/test";
import { open, PLAYER, serveAll, VISITOR } from "./screens.ts";

const SCREENS = {
  "small phone": { width: 320, height: 568 },
  "phone": { width: 390, height: 664 },
  "phone on its side": { width: 664, height: 320 },
  "larger phone on its side": { width: 844, height: 340 },
  "tablet": { width: 768, height: 1024 },
};
const THUMB = 44;

/** What is wider than the screen, when the page scrolls sideways. */
const tooWide = (page: Page) => page.evaluate(() => {
  const { scrollWidth, clientWidth } = document.documentElement;
  if (scrollWidth <= clientWidth) return [];
  const names = [...document.querySelectorAll("body *")].filter((element) => element.getBoundingClientRect().right > clientWidth + 0.5)
    .map((element) => `${element.tagName}.${element.getAttribute("class")} ${Math.round(element.getBoundingClientRect().right - clientWidth)}`);
  return [`${scrollWidth - clientWidth} px`, ...names.slice(0, 5)];
});

/** What a thumb would miss: smaller than it, and too close to something else. */
const missed = (page: Page) => page.evaluate((thumb) => {
  // The main button of a place follows the screen: at the end of it, it is back where it stands.
  if (document.querySelector(".sheet")) for (const scroller of [document.documentElement, document.querySelector("main")!]) scroller.scrollTop = scroller.scrollHeight;
  // Behind an open window, nothing can be pressed.
  const all = [...(document.querySelector("dialog[open]") ?? document).querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, summary, label:has(input)")]
    .filter((element) => !element.closest("label") || element.matches("label"))
    .map((element) => ({ element, box: element.getBoundingClientRect() }))
    .filter(({ box }) => box.width > 0 && box.height > 0);
  // At the edge of a panel that scrolls, the cut row can be brought fully in sight.
  const cut = (element: Element, box: DOMRect) => {
    // The round buttons slide, and the edges say that there are more.
    if (element.closest(".tabs")) return element.matches(".edge") || box.left < 0 || box.right > innerWidth || box.top < 0 || box.bottom > innerHeight;
    const panel = element.closest(":is(main, dialog) :is(.long, .people, .leaf, .shelves, .lineups)")?.getBoundingClientRect();
    const row = element.closest("li, tr")?.getBoundingClientRect() ?? box;
    return panel !== undefined && (Math.min(box.top, row.top) < panel.top || Math.max(box.bottom, row.bottom) > panel.bottom);
  };
  const fixed = (element: Element) => element.closest(".bottom") !== null;
  return all.filter(({ element, box }) => {
    if (cut(element, box)) return false;
    // A bar that explains itself when pressed: missing it costs nothing.
    if (element.matches(".help > button")) return false;
    // Eight pictures in a row, as in the original game: as large as the smallest phone allows.
    const least = element.matches(".tabs a, .slots :is(a, button)") ? 33 : thumb - 0.5;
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

test("the game keeps its size whatever the text size of the browser, and can still be zoomed", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium lets a test change this setting");
  await serveAll(page, true);
  await page.setViewportSize(SCREENS.phone);
  const sizes = () => page.evaluate(() => ["h1", ".bars li", ".notebook dd", ".brand"].map((name) => {
    const element = document.querySelector(name)!;
    return [name, getComputedStyle(element).fontSize, element.getBoundingClientRect().height];
  }));
  await open(page, "/");
  const normal = await sizes();
  const setting = await page.context().newCDPSession(page);
  await setting.send("Page.setFontSizes", { fontSizes: { standard: 32 } });
  await open(page, "/");
  expect(await sizes()).toEqual(normal);
  expect(await page.locator("meta[name=viewport]").getAttribute("content")).not.toMatch(/user-scalable|maximum-scale/);
});

test("a phone on its side: the round buttons stand beside the screen, which has the whole height", async ({ page }) => {
  for (const viewport of [{ width: 568, height: 280 }, { width: 740, height: 340 }, { width: 844, height: 340 }]) {
    await page.setViewportSize(viewport);
    await serveAll(page, true, true);
    for (const path of ["/", "/training", "/club", "/match/7", "/rankings"]) {
      await open(page, path);
      const where = `${viewport.width} ${path}`;
      const main = (await page.locator("main").boundingBox())!;
      const bars = await page.locator(".tools, .purse, .bottom .energy, .tabs, .tabs .here, .test-tools").evaluateAll((all) => all.map((element) => {
        const { left, right, top, bottom } = element.getBoundingClientRect();
        return { name: element.className.toString() || element.getAttribute("aria-label"), left, right, top, bottom };
      }));
      expect.soft(bars.filter(({ left, right, top, bottom }) => left < 0 || right > main.x + 1 || top < 0 || bottom > viewport.height), where).toEqual([]);
      // The round buttons, then the strip with the rest, where nothing covers anything.
      const over = bars.filter((a) => bars.some((b) => a !== b && !/here|tabs/.test(a.name! + b.name) && !/test-tools.*tools$|^tools.*test-tools/.test(`${a.name} ${b.name}`)
        && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1));
      expect.soft(over, where).toEqual([]);
      // They stay there while the page scrolls.
      await page.evaluate(() => window.scrollTo(0, 1000));
      await expect.soft(page.locator(".tabs"), where).toBeInViewport({ ratio: 1 });
      await page.evaluate(() => window.scrollTo(0, 0));
    }
  }
});

/** The height left on a phone by its keyboard. */
const TYPING = { width: 390, height: 330 };

test("the field being filled stays in sight above the keyboard", async ({ page }) => {
  await serveAll(page, false);
  const fields = async (path: string) => {
    await page.setViewportSize(SCREENS.phone);
    await open(page, path);
    await page.setViewportSize(TYPING);
    if (path === "/club") await page.locator(".ground").getByRole("button", { name: /tirelire/ }).click();
    const all = page.locator(path === "/club" ? "dialog input" : "main :is(input:not([type=checkbox], [type=radio]), select)").filter({ visible: true });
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

for (const [name, viewport] of Object.entries({ ...SCREENS, computer: { width: 1366, height: 650 } })) {
  test(`${name}: the window of the test mode leaves the purse and the round buttons in sight`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await serveAll(page, true, true);
    await open(page, "/training");
    await page.locator(".test-tools summary").click();
    const hidden = () => page.evaluate(() => {
      const shown = document.querySelector(".test-window")!.getBoundingClientRect();
      return [...document.querySelectorAll(".purse, .tabs")].map((element) => element.getBoundingClientRect())
        .filter((box) => box.right > shown.left + 1 && box.left < shown.right - 1 && box.bottom > shown.top + 1 && box.top < shown.bottom - 1).length;
    });
    for (const tab of ["Gains", "Joueur", "Club", "Autre"]) {
      await page.locator(".test-window").getByRole("button", { name: tab, exact: true }).click();
      expect.soft(await hidden(), tab).toBe(0);
      const small = await page.locator(".test-window button").evaluateAll((all) => all.map((button) => button.getBoundingClientRect())
        .filter(({ width, height }) => width < 43.5 || height < 43.5).length);
      expect.soft(small, tab).toBe(0);
      const cut = await page.locator(".test-window .shortcuts, .test-window .shortcuts *").evaluateAll((all) =>
        all.filter((element) => element instanceof HTMLElement && element.scrollWidth > element.clientWidth + 1 && element.clientWidth > 0).map((element) => element.textContent));
      expect.soft(cut, tab).toEqual([]);
    }
  });
}

test("a name opens from its whole row, and the small links of a club, a notebook and a match from around them", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await serveAll(page, true);
  const targets = [
    ["/rankings", ".ranking .name > a"], ["/rankings/clubs", ".ranking .name > a"], ["/leagues/2/1", "th .name > a"], ["/club", ".one-club .standing a"],
    ["/club", ".members .name > a"], ["/players/Ada", ".notebook dd > a"], ["/", ".notebook dd > a"], ["/", ".notebook dd > button"], ["/", ".own-words .words"], ["/match/8", ".match-controls button"],
  ] as const;
  for (const [path, name] of targets) {
    await open(page, path);
    if (name.startsWith(".members")) await page.getByRole("button", { name: /^Effectif/ }).click();
    const target = page.locator(name).first();
    await target.evaluate((element) => element.scrollIntoView({ block: "center" }));
    // How far up and down a finger still hits it.
    const height = await target.evaluate((element) => {
      const { left, width, top, bottom } = element.getBoundingClientRect();
      const hit = (y: number) => element.contains(document.elementFromPoint(left + width / 2, y));
      let [from, to] = [(top + bottom) / 2, (top + bottom) / 2];
      while (hit(from - 1)) from -= 1;
      while (hit(to + 1)) to += 1;
      return to - from;
    });
    expect.soft(height, `${path}: ${name}`).toBeGreaterThanOrEqual(38);
  }
});
