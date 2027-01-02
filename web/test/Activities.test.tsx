import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { JOBS } from "../../server/src/content/jobs.ts";
import { SKILLS, SKILLS_OF } from "../../server/src/game/skills.ts";
import { POSITIONS } from "../../server/src/look.ts";
import type { Staging } from "../src/activities/Act.tsx";
import { drillOf } from "../src/activities/drills.tsx";
import { shiftOf } from "../src/activities/shifts.tsx";
import { stillOf } from "../src/activities/stills.tsx";
import { Character } from "../src/character/Character.tsx";
import { App } from "../src/App.tsx";
import { Infirmary, Massage } from "../src/character/Physio.tsx";
import { tierOf, type Tier } from "../src/tiers.ts";
import { card } from "./helpers/clubs.ts";
import { PROGRESS, TRAINING } from "./helpers/progress.ts";
import { LOOK, serve, ZOE } from "./helpers/server.ts";

const PLAYER = { nickname: "Zoé", look: LOOK, number: 9, club: card("nap") };

/** The place and the scene, without the identifiers, which change on every drawing. */
function draw({ Place, Scene }: Staging, tier: Tier = 0) {
  const { container, unmount } = render(<><Place tier={tier} /><Scene player={PLAYER} tier={tier} /></>);
  const drawn = [...container.children].map(({ outerHTML }) => outerHTML.replace(/id="[^"]*"/g, "").replace(/url\(#[^)]*\)/g, "url()"));
  expect(container.querySelector("[style], image"), "refused by the content policy").toBeNull();
  unmount();
  return drawn;
}

test("every training has its own scene, in at least eight places", () => {
  const drawn = SKILLS.map((skill) => draw(drillOf(skill)));
  expect(new Set(drawn.map(([, scene]) => scene)).size).toBe(SKILLS.length);
  expect(new Set(drawn.map(([place]) => place)).size).toBeGreaterThanOrEqual(8);
});

const ALL_TIERS: readonly Tier[] = [0, 1, 2, 3];

test("the tier rises with popularity, and has no end", () => {
  expect([1, 4, 5, 9, 10, 19, 20, 5000].map(tierOf)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
});

const SCENES: [string, Staging][] = [
  ...SKILLS.map((skill): [string, Staging] => [skill, drillOf(skill)]),
  ...JOBS.map((job): [string, Staging] => [job, shiftOf(job)]),
  ["physio", {
    Place: Infirmary,
    Scene: ({ player, tier }) => <Massage player={player} tier={tier} treatments={0} />,
  }],
];

test.each(SCENES)("%s takes place somewhere else, in another way, in each tier", (name, staging) => {
  const drawn = ALL_TIERS.map((tier) => draw(staging, tier));
  expect(new Set(drawn.map(([place]) => place)).size).toBe(ALL_TIERS.length);
  // Nobody sees the clothes of who works under the costume of the mascot, and a goalkeeper waits alone.
  if (!["mascot-stand-in", "long_shots"].includes(name)) expect(new Set(drawn.map(([, scene]) => scene)).size).toBe(ALL_TIERS.length);
});

test("nobody with a diploma jumps on a patient", () => {
  const second = (tier: Tier) => render(<Massage player={PLAYER} tier={tier} treatments={2} />).container.querySelector(".jumped-on");
  expect(second(1)).toBeTruthy();
  expect(second(2)).toBeNull();
});

test("the arms and legs move in a scene, with what the hands hold, and nowhere else", () => {
  const { Scene } = shiftOf("ball-ironer");
  const scene = render(<Scene player={PLAYER} tier={0} />).container;
  for (const limb of ["arm", "leg"]) for (const side of ["left", "right"]) expect(scene.querySelector(`.${limb}.${side}`), `${side} ${limb}`).toBeTruthy();
  expect(render(<Character look={LOOK} label="Zoé" />).container.querySelector(".arm, .leg")).toBeNull();
});

test("a skill without a scene borrows one", () => {
  expect(draw(drillOf("gone"))).toEqual(draw(drillOf("shooting")));
});

test("every job has its own scene, in at least ten places", () => {
  const drawn = JOBS.map((job) => draw(shiftOf(job)));
  expect(new Set(drawn.map(([, scene]) => scene)).size).toBe(JOBS.length);
  expect(new Set(drawn.map(([place]) => place)).size).toBeGreaterThanOrEqual(10);
});

test.each(["gone", "constructor"])("a job that left the game still has a scene: %s", (job) => {
  expect(draw(shiftOf(job))).toHaveLength(2);
});

test("the scene of the training that goes on shows the player at it", async () => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
  const activity = { ...TRAINING.activity!, kind: "training" as const, skill: "stamina" as const, endsAt: "2999-01-04T12:04:00.000Z" };
  serve({ "GET /api/me": { status: 200, body: ZOE }, "GET /api/progress": { status: 200, body: { ...PROGRESS, activity } } });
  history.replaceState(null, "", "/training");
  render(<App />);
  await screen.findByRole("heading", { name: "In training: Stamina" });
  expect(document.querySelector(".under-way .running")).toBeTruthy();
  expect(document.querySelector(".under-way .passing-by")).toBeTruthy();
});

test.each([["training", "/training"], ["job", "/jobs"]])("a %s that goes on follows the popularity of the player", async (kind, path) => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
  const activity = { ...TRAINING.activity!, kind, skill: "stamina", job: "offside-line-painter", coins: 5, endsAt: "2999-01-04T12:04:00.000Z" };
  const seen = [];
  for (const level of [1, 30]) {
    serve({ "GET /api/me": { status: 200, body: ZOE }, "GET /api/progress": { status: 200, body: { ...PROGRESS, popularity: { ...PROGRESS.popularity, level }, activity } } });
    history.replaceState(null, "", path);
    const { unmount } = render(<App />);
    await waitFor(() => expect(document.querySelector(".under-way .scenery")).toBeTruthy());
    seen.push(document.querySelector(".under-way .scenery")!.innerHTML);
    unmount();
  }
  expect(seen[0]).not.toBe(seen[1]);
});

test("the training is chosen where it takes place, in a kit that gets washed once the player is known", async () => {
  const seen = [];
  for (const level of [1, 5, 10, 20]) {
    serve({ "GET /api/me": { status: 200, body: ZOE }, "GET /api/progress": { status: 200, body: { ...PROGRESS, popularity: { ...PROGRESS.popularity, level } } } });
    history.replaceState(null, "", "/training");
    const { unmount } = render(<App />);
    await waitFor(() => expect(document.querySelector(".stage .act")).toBeTruthy());
    seen.push({ place: document.querySelector(".stage .scenery")!.innerHTML.replace(/_r_\w+_/g, ""), muddy: document.querySelector('.stage .act [fill="#6b4320"]') !== null });
    unmount();
  }
  expect(new Set(seen.map(({ place }) => place)).size).toBe(4);
  expect(seen.map(({ muddy }) => muddy)).toEqual([true, true, false, false]);
});

test("choosing a training shows its place and the player held in the middle of it, without any motion", async () => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
  serve({ "GET /api/me": { status: 200, body: ZOE }, "GET /api/progress": { status: 200, body: PROGRESS } });
  history.replaceState(null, "", "/training");
  render(<App />);
  const seen = () => ["scenery", "still"].map((part) => {
    const drawn = document.querySelectorAll(`.stage .${part}`);
    expect(drawn).toHaveLength(1);
    return drawn[0]!.innerHTML.replace(/_r_\w+_/g, "");
  });
  await screen.findByRole("button", { name: /^Stamina/ });
  const [place, picture] = seen();
  fireEvent.click(screen.getByRole("button", { name: /^Stamina/ }));
  expect(seen()[0]).not.toBe(place);
  expect(seen()[1]).not.toBe(picture);
  expect(document.querySelector(".stage .still :is(.arm, .leg, .running)")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /^Shooting/ }));
  expect(seen()).toEqual([place, picture]);
});

test("every training has its own picture, and another one in each tier", () => {
  const draw = (skill: string, tier: Tier) => {
    const Picture = stillOf(skill);
    const drawn = renderToStaticMarkup(<Picture player={PLAYER} tier={tier} />);
    expect(drawn, "refused by the content policy").not.toMatch(/ style=|<image/);
    return drawn;
  };
  expect(new Set(SKILLS.map((skill) => draw(skill, 0))).size).toBe(SKILLS.length);
  for (const skill of SKILLS) expect(new Set(ALL_TIERS.map((tier) => draw(skill, tier))).size, skill).toBe(4);
  expect(draw("gone", 0)).toBe(draw("shooting", 0));
});

test.each(POSITIONS)("the trainings of a %s all take place somewhere else, however famous they are", (position) => {
  for (const tier of [0, 1, 2, 3] as const) {
    const places = SKILLS_OF[position].map((skill) => {
      const { Place } = drillOf(skill);
      return renderToStaticMarkup(<Place tier={tier} />);
    });
    expect(new Set(places).size, `tier ${tier}`).toBe(5);
  }
});
