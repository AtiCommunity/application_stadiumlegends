import { render, screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import type { Profile } from "../../server/src/api.ts";
import { COLOURS } from "../../server/src/content/clubs.ts";
import { ITEMS } from "../../server/src/content/items.ts";
import { outfitOf, SLOTS } from "../../server/src/game/gear.ts";
import { App } from "../src/App.tsx";
import { SQUIRRELS } from "./helpers/clubs.ts";
import { PROGRESS, RECORD } from "./helpers/progress.ts";
import { serve, ZOE } from "./helpers/server.ts";

const ok = (body: unknown) => ({ status: 200, body });
const DRESSED = { ...ZOE.player!, club: SQUIRRELS, outfit: outfitOf(Object.keys(ITEMS)) };
const ADA: Profile = { ...DRESSED, nickname: "Ada", skills: PROGRESS.skills, talent: 50, rank: 2, level: 1, record: RECORD, trophies: [] };

beforeEach(() => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
});

/** Nothing bought shows: only the shirt of the first day, in the colours of the club. */
function expectClubShirt(drawing: Element) {
  const [light, dark] = COLOURS[SQUIRRELS.crest!.colours]!;
  const stops = [...drawing.querySelectorAll("linearGradient[id$=shirt] stop")].map((stop) => stop.getAttribute("stop-color"));
  expect(stops).toEqual([light, dark]);
  for (const slot of ["head", "accessory", "gloves"]) expect(drawing.querySelector(`[data-layer=${slot}]`)!.childElementCount, slot).toBe(0);
  expect(drawing.querySelector("[data-layer=shirt] [fill$='shirt)']")).not.toBeNull();
}

test.each([
  ["/"], ["/wardrobe"], ["/shop"], ["/look"], ["/hired"], ["/training"], ["/training", "training"], ["/jobs", "job"], ["/physio"], ["/players/Ada"],
])("on %s (busy: %s), gear leaves the looks alone and the player wears the club's shirt", async (path, kind?: string) => {
  expect(Object.keys(DRESSED.outfit)).toHaveLength(SLOTS.length);
  const now = Date.parse(PROGRESS.now);
  const times = { startedAt: PROGRESS.now, endsAt: new Date(now + 600_000).toISOString() };
  const activity = kind === "job" ? { kind, job: PROGRESS.jobs[0]!.job, coins: 5, ...times } : kind ? { kind, skill: "passing", ...times } : null;
  serve({
    "GET /api/me": ok({ ...ZOE, player: DRESSED }),
    "GET /api/progress": ok({ ...PROGRESS, activity }),
    "GET /api/players/Ada": ok(ADA),
  });
  history.replaceState(null, "", path);
  render(<App />);
  const drawing = await screen.findByRole("img", { name: path === "/players/Ada" ? "Ada" : "Zoé" });
  // The physio and the coach wear what they like.
  expectClubShirt(drawing.querySelector(".patient, .performer") ?? drawing);
  // The day they are hired, players have no buttons yet.
  const button = document.querySelector(".tabs .portrait");
  expect(button === null).toBe(path === "/hired");
  if (button) expectClubShirt(button);
});
