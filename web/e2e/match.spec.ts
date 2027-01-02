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
    await expect(page.getByRole("group", { name: "Score" })).toHaveText("1 - 0", { timeout: 20_000 });
    await expect(page.getByText("Terminé", { exact: true })).toBeVisible({ timeout: 15_000 });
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
    document.querySelector(".match-stage .fighter.carrier")!.getAnimations().map(({ playState, playbackRate }) => [playState, playbackRate]));
  await page.getByRole("button", { name: "Pause" }).click();
  expect(await states()).toEqual([["paused", 1]]);
  await page.getByRole("button", { name: "Vitesse : ×1" }).click();
  await page.getByRole("button", { name: "Reprendre" }).click();
  expect(await states()).toEqual([["running", 2]]);
});

for (const [width, height] of [[390, 664], [1366, 650]] as const) {
  test(`whoever has the ball goes towards the goal they attack, with the scenery and the small pitch, in ${width} x ${height} px`, async ({ page }) => {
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
      const { shot, from: whole, way, track } = await page.evaluate(() => {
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
          return { ball: middle(".stage-ball svg") - scenery, carrier: middle(stage.querySelector(".fighter.carrier") ? ".fighter.carrier svg" : ".runner.carrier") - scenery, rival: stage.querySelector(".fighter.rival") ? middle(".fighter.rival") - scenery : 0, scenery: -scenery, small: middle(".stage-field i svg") };
        });
        // Almost over: at their very end, movements would start again after the break.
        for (const animation of animations) animation.currentTime = 4 * beat - 1;
        // Not what the passage before was.
        return { shot: stage.className.replace(/ after-\S+/g, ""), from: stage.className, way: Number(stage.style.getPropertyValue("--way")), track };
      });
      const forward = (what: keyof (typeof track)[number], way: number, from: number, to: number) => {
        for (let step = from + 1; step <= to; step++) expect((track[step]![what] - track[step - 1]![what]) * way, `${what}, ${whole}, step ${step}`).toBeGreaterThan(-1);
        return (track[to]![what] - track[from]![what]) * way;
      };
      if (!/freeKick|kickOff/.test(shot)) {
        seen.add(shot);
        // Before anybody leans to kick it. A loose ball only follows the carrier once they have run up to it.
        for (const what of ["ball", "carrier", "scenery", ...(/ pass/.test(shot) ? [] : ["small"] as const)] as const) expect(forward(what, way, what === "ball" ? 6 : 2, 18), `${what}, ${shot}`).toBeGreaterThan(3);
        // On the small pitch, as in the original game, a pass goes all at once, and the ball rests most of the time.
        if (/ pass/.test(shot)) expect(forward("small", way, 20, 34), shot).toBeGreaterThan(3);
        if (!/ long|match-far/.test(shot)) expect(track.filter(({ small }, step) => step > 0 && Math.abs(small - track[step - 1]!.small) < 0.05).length, shot).toBeGreaterThan(20);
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

for (const [width, height] of [[360, 640], [844, 340], [820, 1180], [1024, 768], [1366, 650]] as const) {
  test(`names stand at the foot of the frame, one on each side, and cover nothing, in ${width} x ${height} px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.route("**/api/me", (route) => route.fulfill({ json: { player, account: "guest" } }));
    await serveProgress(page);
    const named = (side: typeof MATCH.home) => ({ ...side, players: side.players.map((one) => ({ ...one, name: LONGEST.name })) });
    const moments = [{ minute: 5, side: "home", action: "save", line: 2, actor: 9, rival: 0 }];
    await page.route("**/api/matches/7", (route) => route.fulfill({ json: { ...OVER, home: named(OVER.home), away: named(OVER.away), moments } }));
    await page.clock.install();
    await page.goto("/match/7");
    await page.getByRole("button", { name: "Revoir le match" }).click();
    for (let second = 0; second < 60 && !await page.locator(".match-stage.save").count(); second++) await page.clock.runFor(1000);
    const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
    const [frame, view, left, right, field, controls] = [await box(".stage-frame"), await box(".stage-view"), await box(".stage-name.left"), await box(".stage-name.right"), await box(".stage-field"), await box(".match-controls")];
    for (const name of [left, right]) {
      // Inside the frame, and below the players.
      expect(name.y).toBeGreaterThanOrEqual(view.y + view.height - 0.1);
      expect(name.y + name.height).toBeLessThanOrEqual(frame.y + frame.height);
      expect(name.width).toBeGreaterThan(130);
    }
    expect(left.x + left.width).toBeLessThan(right.x);
    // Grass and players go on between the names, down to the edge of the frame.
    for (const what of [".stage-crowd rect >> nth=-1", ".fighter.carrier svg > g >> nth=0"]) {
      const { y, height } = await box(what);
      expect(y + height, what).toBeGreaterThanOrEqual(frame.y + frame.height - 3);
    }
    await expect(page.locator(".stage-names")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    // The small pitch has its whole line, up to the buttons beside it.
    expect(field.y).toBeGreaterThanOrEqual(frame.y + frame.height);
    expect(field.x).toBeCloseTo(frame.x, 0);
    expect(controls.x - field.x - field.width).toBeLessThan(20);
    // As high as they are, and its goal areas are never wider than they are high.
    expect(field.height).toBeCloseTo(controls.height, 0);
    const area = await box(".field-lines path >> nth=0");
    expect(area.width).toBeLessThan(area.height);
  });
}

for (const [width, height] of [[320, 568], [390, 664], [568, 320], [640, 420], [844, 390], [820, 1180], [1366, 650]] as const) {
  test(`a free kick is not squeezed: shooter, ball, wall and goalkeeper stand apart, in ${width} x ${height} px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.route("**/api/me", (route) => route.fulfill({ json: { player, account: "guest" } }));
    await serveProgress(page);
    const moments = [{ minute: 5, side: "home", action: "goal", line: 2, actor: 9, rival: 0, foul: { by: 3, line: 1 } }];
    await page.route("**/api/matches/7", (route) => route.fulfill({ json: { ...OVER, moments } }));
    await page.clock.install();
    await page.goto("/match/7");
    await page.getByRole("button", { name: "Revoir le match" }).click();
    for (let second = 0; second < 60 && !await page.locator(".match-stage.freeKick").count(); second++) await page.clock.runFor(500);
    await page.getByRole("button", { name: "Pause" }).click();
    const row = await page.evaluate(() => {
      const stage = document.querySelector<HTMLElement>(".match-stage")!;
      // Everybody is in place, and nobody has moved yet.
      for (const animation of stage.getAnimations({ subtree: true })) animation.currentTime = Math.min(1.15 * parseFloat(stage.style.getPropertyValue("--beat")), Number(animation.effect!.getComputedTiming().endTime) - 1);
      const box = (selector: string) => {
        const { left, right } = stage.querySelector(selector)!.getBoundingClientRect();
        return [left, right] as const;
      };
      return [box(".stage-view"), box(".runner.carrier"), box(".stage-ball svg"), box(".waller:first-child"), box(".waller:last-child"), box(".runner.rival")] as const;
    });
    const [view, shooter, ball, first, last, keeper] = row;
    const room = view[1] - view[0];
    expect(shooter[0], "the shooter is whole").toBeGreaterThanOrEqual(view[0]);
    expect(first[0] - ball[1], "from the ball to the wall").toBeGreaterThan(room * 0.1);
    expect(keeper[0], "the goalkeeper is not one of the wall").toBeGreaterThan(last[1]);
    expect(keeper[1], "the goalkeeper is whole").toBeLessThanOrEqual(view[1]);
  });
}

/** Every action of a match, for one side then the other. */
const EVERYTHING = (["save", "block", "goal", "miss", "woodwork"] as const).flatMap((action) =>
  [{ side: "home", line: 2 }, { side: "away", line: 11 }, ...(action === "block" ? [] : [{ side: "home", line: 2, foul: { by: 3, line: 1 } }])]
    .map((moment) => ({ action, actor: 9, rival: action === "block" ? 2 : 0, ...moment })))
  .map((moment, index) => ({ ...moment, minute: 3 + index * 6 }));

/** Shots from far away, headers, goalkeepers who shoot from home or are stopped far from it. */
const SPECIAL = [
  { side: "home", action: "goal", kind: "long" }, { side: "away", action: "save", kind: "long" }, { side: "home", action: "block", kind: "long" },
  { side: "away", action: "goal", kind: "header" }, { side: "home", action: "miss", kind: "header" },
  { side: "home", action: "save", kind: "clearance", actor: 0 }, { side: "away", action: "goal", kind: "clearance", actor: 0 }, { side: "away", action: "miss", kind: "clearance", actor: 0 },
  { side: "home", action: "block", kind: "close", report: "keeper", actor: 0, rival: 4 }, { side: "away", action: "goal", kind: "empty", report: "empty", actor: 4 },
  { side: "away", action: "block", kind: "close", report: "keeper", actor: 0, rival: 4 }, { side: "home", action: "woodwork", kind: "empty", report: "empty", actor: 4 },
].map((moment, index) => ({ line: 1, actor: 9, rival: moment.action === "block" ? 2 : 0, minute: 3 + index * 6, ...moment }));
const USUAL_SHOTS = ["kickOff", "pass", "kept", "lost", "block", "goal", "save", "miss", "woodwork", "foul", "freeKick", "pass-short", "pass-high", "pass-back"];
const SPECIAL_SHOTS = ["goal held match-far", "save held match-far", "miss held match-far", "woodwork held match-far", "match-headed", "pass-home match-far"];

for (const [width, height, what, moments, shots] of [
  ...([[390, 664], [390, 844], [430, 932], [640, 420], [820, 1180], [1366, 650]] as const).map(([width, height]) => [width, height, "usual", EVERYTHING, USUAL_SHOTS] as const),
  ...([[390, 844], [820, 1180], [1366, 650]] as const).map(([width, height]) => [width, height, "special", SPECIAL, SPECIAL_SHOTS] as const),
]) {
  test(`nothing jumps from one place to another, within a passage or from one to the next, ${what} shots, in ${width} x ${height} px`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height });
    await page.route("**/api/me", (route) => route.fulfill({ json: { player, account: "guest" } }));
    await serveProgress(page);
    await page.route("**/api/matches/7", (route) => route.fulfill({ json: { ...OVER, moments } }));
    await page.clock.install();
    await page.goto("/match/7");
    await page.getByRole("button", { name: "Revoir le match" }).click();
    /** Looks at the passage under way, a fortieth of a beat after another, and leaves it at its end. */
    const look = () => page.evaluate(() => {
      const stage = document.querySelector<HTMLElement>(".match-stage")!;
      const view = stage.querySelector(".stage-view")!.getBoundingClientRect();
      const beat = parseFloat(stage.style.getPropertyValue("--beat"));
      const beats = /freeKick|goal|save|miss|woodwork/.test(stage.className) ? 5 : 4;
      const animations = stage.getAnimations({ subtree: true });
      const frames = [];
      for (let step = 0; step <= beats * 40; step++) {
        // A movement at its very end would start again after the break.
        for (const animation of animations) animation.currentTime = Math.min(step * beat / 40, beats * beat - 1, Number(animation.effect!.getComputedTiming().endTime) - 1);
        const at = (element: Element) => {
          const { left, top, width, height } = element.getBoundingClientRect();
          return { x: (left + width / 2 - view.left) / view.width, y: (top + height / 2 - view.top) / view.width, size: height / view.width };
        };
        const things: Record<string, { x: number; y: number; size: number; seen: number }> = {
          ball: { ...at(stage.querySelector(".stage-ball svg")!), seen: 1 },
          scenery: { ...at(stage.querySelector(".stage-crowd")!), seen: 1 },
          small: { ...at(stage.querySelector(".stage-field i svg")!), seen: 1 },
        };
        stage.querySelectorAll(".fighter, .runner, .referee").forEach((one, index) => {
          const drawing = one.querySelector("svg")!;
          if (getComputedStyle(drawing).visibility === "hidden") return;
          const box = drawing.getBoundingClientRect();
          const wide = Math.min(box.right, view.right) - Math.max(box.left, view.left);
          const high = Math.min(box.bottom, view.bottom) - Math.max(box.top, view.top);
          const seen = wide > 0 && high > 0 ? wide * high / box.width / box.height : 0;
          things[(one as HTMLElement).dataset.who ?? `${one.className} ${index}`] = { ...at(drawing), seen };
        });
        frames.push(things);
      }
      return { shot: stage.className, frames };
    });
    type Frame = Awaited<ReturnType<typeof look>>["frames"][number];
    const jumps = new Set<string>();
    const compare = (before: Frame, after: Frame, most: number, where: string) => {
      for (const thing of new Set([...Object.keys(before), ...Object.keys(after)])) {
        const [one, two] = [before[thing], after[thing]];
        // Out of sight, everybody goes wherever they like.
        if ((one?.seen ?? 0) < 0.08 && (two?.seen ?? 0) < 0.08) continue;
        if (!one || !two) jumps.add(`${where}: ${thing} ${one ? "vanishes" : "appears"}`);
        else {
          const gone = Math.max(Math.hypot(two.x - one.x, two.y - one.y), Math.abs(two.size - one.size));
          if (gone > most) jumps.add(`${where}: ${thing} jumps by ${Math.round(gone * 100)}% of the scene`);
        }
      }
    };
    let last: Awaited<ReturnType<typeof look>> | null = null;
    const seen = new Set<string>();
    for (;;) {
      await page.getByRole("button", { name: "Pause" }).click();
      const now = await look();
      now.frames.slice(1).forEach((frame, index) => compare(now.frames[index]!, frame, 0.12, `${now.shot}, beat ${(index + 1) / 40}`));
      if (last) compare(last.frames.at(-1)!, now.frames[0]!, 0.015, `${last.shot} > ${now.shot}`);
      seen.add(now.shot);
      last = now;
      const ball = await page.locator(".stage-ball").elementHandle();
      await page.getByRole("button", { name: "Reprendre" }).click();
      while (await ball!.evaluate((before) => before.isConnected)) await page.clock.runFor(250);
      if (await page.locator(".match-stage").count() === 0) break;
    }
    for (const shot of shots) expect([...seen].join()).toContain(shot);
    expect([...jumps]).toEqual([]);
  });
}
