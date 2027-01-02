import { expect, test } from "@playwright/test";
import { badge, card } from "../test/helpers/clubs.ts";
import { GOAL, MATCH, OVER } from "../test/helpers/match.ts";
import { serveProgress } from "./progress.ts";

test.use({ locale: "fr-FR" });

const look = { skin: 0, head: 0, eyes: 0, nose: 0, mouth: 0, ears: 0, hair: 0, hairColor: 0, facialHair: 0 };
const player = { nickname: "WWWWWWWWWWWWWWWWWWWW", position: "forward", look, nationality: "FR", number: 9, passingStyle: "mixed", tacklingStyle: "normal", outfit: {}, club: card("odd-socks") };
const LONGEST = { name: player.nickname, position: "midfielder" };

for (const width of [320, 390, 768, 1280]) {
  test(`a match is followed live, then read, in ${width} px`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.setViewportSize({ width, height: 700 });
    await page.route("**/api/me", (route) => route.fulfill({ json: { player, account: "guest" } }));
    await serveProgress(page);
    // The clock of these answers runs faster: one second between two moments.
    const clubs = {
      home: { club: badge("odd-socks", 2), players: MATCH.home.players.map(() => LONGEST) },
      away: { club: { ...badge("cheese"), game: null, name: "W".repeat(24) }, players: MATCH.away.players.map(() => LONGEST) },
    };
    const soon = (match: typeof MATCH) => ({ ...match, ...clubs, nextAt: match.nextAt && new Date(Date.parse(match.now) + 1000).toISOString() });
    const answers = [MATCH, GOAL, OVER].map(soon);
    await page.route("**/api/matches/7", (route) => route.fulfill({ json: answers.length > 1 ? answers.shift() : answers[0] }));
    await page.goto("/match/7");
    const fits = async (state: string) =>
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), state).toBeLessThanOrEqual(0);
    await expect(page.getByText("En direct", { exact: true })).toBeVisible();
    // The shirts of both sides stand around the score, with the minute of the last moment.
    await expect(page.locator(".jersey")).toHaveCount(2);
    await expect(page.locator(".badge.live b")).toHaveText(/^\d+'$/);
    await expect(page.locator(".match-stage .carrier")).toBeVisible();
    await fits("live");
    await expect(page.getByRole("group", { name: "Score" })).toHaveText("1 - 0");
    await expect(page.getByText("Terminé", { exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: "Ton match" })).toContainText("8,5");
    await expect(page.locator(".match-stage")).toHaveCount(0);
    await fits("over");
    // The score stays in sight at the bottom of the page.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(page.getByRole("group", { name: "Score" })).toBeInViewport();
    expect(errors).toEqual([]);
  });
}

test("a replay stops and goes on with every movement, even those still to come", async ({ page }) => {
  await page.route("**/api/me", (route) => route.fulfill({ json: { player, account: "guest" } }));
  await serveProgress(page);
  await page.route("**/api/matches/7", (route) => route.fulfill({ json: OVER }));
  await page.goto("/match/7");
  await page.getByRole("button", { name: "Revoir le match" }).click();
  const states = () => page.evaluate(() =>
    document.querySelector(".match-stage .leaving")!.getAnimations().map(({ playState, playbackRate }) => [playState, playbackRate]));
  await page.getByRole("button", { name: "Pause" }).click();
  expect(await states()).toEqual([["paused", 1]]);
  await page.getByRole("button", { name: "Vitesse : ×1" }).click();
  await page.getByRole("button", { name: "Reprendre" }).click();
  expect(await states()).toEqual([["running", 2]]);
});

for (const [width, height] of [[390, 664], [1366, 650]] as const) {
  test(`whoever has the ball goes towards the goal they attack, with the scenery and the small pitch, in ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.route("**/api/me", (route) => route.fulfill({ json: { player, account: "guest" } }));
    await serveProgress(page);
    const moments = (["save", "block", "goal", "miss", "woodwork", "block"] as const).map((action, index) =>
      ({ minute: 5 + index * 10, side: index % 2 ? "home" : "away", action, line: index === 1 ? 11 : 2, actor: 9, rival: 2, ...(index === 3 && { foul: { by: 3, line: 1 } }) }));
    await page.route("**/api/matches/7", (route) => route.fulfill({ json: { ...OVER, moments } }));
    // The passages do not wait for a real clock: each one is looked at instant by instant.
    await page.clock.install();
    await page.goto("/match/7");
    await page.getByRole("button", { name: "Revoir le match" }).click();
    const seen = new Set<string>();
    for (let passage = 0; passage < 19; passage++) {
      await page.getByRole("button", { name: "Pause" }).click();
      // Every instant of the passage, one after another.
      const { shot, way, track } = await page.evaluate(() => {
        const stage = document.querySelector<HTMLElement>(".match-stage")!;
        const middle = (selector: string) => {
          const { left, width } = stage.querySelector(selector)!.getBoundingClientRect();
          return left + width / 2;
        };
        const beat = parseFloat(stage.style.getPropertyValue("--beat"));
        const animations = stage.getAnimations({ subtree: true });
        const track = Array.from({ length: 41 }, (_, step) => {
          for (const animation of animations) animation.currentTime = step * beat / 10;
          const scenery = stage.querySelector(".stage-crowd")!.getBoundingClientRect().left;
          return { ball: middle(".stage-ball svg") - scenery, carrier: middle(stage.querySelector(".fighter.carrier") ? ".fighter.carrier" : ".runner.carrier") - scenery, rival: stage.querySelector(".fighter.rival") ? middle(".fighter.rival") - scenery : 0, scenery: -scenery, small: middle(".stage-field i svg") };
        });
        // Almost over: at their very end, movements would start again after the break.
        for (const animation of animations) animation.currentTime = 4 * beat - 1;
        return { shot: stage.className, way: Number(stage.style.getPropertyValue("--way")), track };
      });
      const forward = (what: keyof (typeof track)[number], way: number, from: number, to: number) => {
        for (let step = from + 1; step <= to; step++) expect((track[step]![what] - track[step - 1]![what]) * way, `${what}, ${shot}, step ${step}`).toBeGreaterThan(-1);
        return (track[to]![what] - track[from]![what]) * way;
      };
      if (!/freeKick|kickOff/.test(shot)) {
        seen.add(shot);
        for (const what of ["ball", "carrier", "scenery", "small"] as const) expect(forward(what, way, 2, 22), `${what}, ${shot}`).toBeGreaterThan(3);
        // Then whoever won it starts the other way.
        if (/lost(?! foul)|block/.test(shot)) for (const what of ["ball", "rival", "scenery", "small"] as const) expect(forward(what, -way, 28, 40), `${what}, ${shot}, won`).toBeGreaterThan(3);
      }
      const ball = await page.locator(".stage-ball").elementHandle();
      await page.getByRole("button", { name: "Reprendre" }).click();
      while (await ball!.evaluate((before) => before.isConnected)) await page.clock.runFor(500);
    }
    for (const shot of ["pass", "kept", "lost", "block", "goal", "save", "foul"]) expect([...seen].join()).toContain(shot);
  });
}
