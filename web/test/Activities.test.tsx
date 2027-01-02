import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { JOBS } from "../../server/src/content/jobs.ts";
import type { Staging } from "../src/activities/Act.tsx";
import { drillOf } from "../src/activities/drills.tsx";
import { shiftOf } from "../src/activities/shifts.tsx";
import { Character } from "../src/character/Character.tsx";
import { App } from "../src/App.tsx";
import { card } from "./helpers/clubs.ts";
import { PROGRESS, TRAINING } from "./helpers/progress.ts";
import { LOOK, serve, ZOE } from "./helpers/server.ts";

const PLAYER = { nickname: "Zoé", look: LOOK, club: card("nap") };

/** The place and the scene, without the identifiers, which change on every drawing. */
function draw({ Place, Scene }: Staging) {
  const { container, unmount } = render(<><Place /><Scene player={PLAYER} /></>);
  const drawn = [...container.children].map(({ outerHTML }) => outerHTML.replace(/id="[^"]*"/g, "").replace(/url\(#[^)]*\)/g, "url()"));
  expect(container.querySelector("[style], image"), "refused by the content policy").toBeNull();
  unmount();
  return drawn;
}

/** The other skills borrow a scene until theirs is drawn. */
const DRAWN = ["shooting", "passing", "tackling", "reflexes", "stamina"];

test("every training that is drawn has its own place and its own scene", () => {
  const drawn = DRAWN.map((skill) => draw(drillOf(skill)));
  for (const part of [0, 1]) expect(new Set(drawn.map((drill) => drill[part])).size).toBe(DRAWN.length);
});

test("the arms and legs move in a scene, with what the hands hold, and nowhere else", () => {
  const { Scene } = shiftOf("ball-ironer");
  const scene = render(<Scene player={PLAYER} />).container;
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
