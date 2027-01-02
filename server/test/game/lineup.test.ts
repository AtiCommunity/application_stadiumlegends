import { expect, test } from "vitest";
import { worthIn, pickLineup, type Candidate } from "../../src/game/lineup.ts";
import { FORMATION, FORMATIONS, moveWishes } from "../../src/game/formation.ts";
import { createRandom } from "../../src/game/random.ts";
import { SKILLS, STARTING_SKILLS, type Skills } from "../../src/game/skills.ts";
import { strength } from "../../src/game/strength.ts";
import { POSITIONS, type Position } from "../../src/look.ts";

const beginner = strength(STARTING_SKILLS, "forward", null);
const nobody = FORMATION.map(() => null);

const player = (accountId: number, position: Position, skills: Partial<Skills> = {}): Candidate =>
  ({ accountId, name: `Player ${accountId}`, position, skills: { ...STARTING_SKILLS, ...skills }, outfit: {}, drink: null });

/** A club of up to 18 players, each rather good at what their position asks. */
function randomClub(random: () => number): Candidate[] {
  return Array.from({ length: 1 + Math.floor(random() * 18) }, (_, index) => player(
    index + 1, POSITIONS[Math.floor(random() * 4)]!, Object.fromEntries(SKILLS.map((skill) => [skill, 10 + Math.floor(random() * 90)]))));
}

const total = (club: Candidate[], lineup: (number | null)[]) => lineup.reduce<number>((sum, id, place) => {
  const found = club.find(({ accountId }) => accountId === id);
  return sum + (found ? worthIn(found, FORMATION[place]!) : beginner);
}, 0);

test("everyone plays in their own position when there is room, even beginners who are all worth the same", () => {
  const club = [player(1, "forward"), player(2, "goalkeeper"), player(3, "midfielder"), player(4, "defender"), player(5, "forward")];
  const lineup = pickLineup(club, nobody);
  expect(club.map(({ accountId }) => FORMATION[lineup.indexOf(accountId)])).toEqual(club.map(({ position }) => position));
  expect(lineup.filter((id) => id === null)).toHaveLength(6);
});

test("the best of two goalkeepers keeps the goal, and the other stays out of a full side", () => {
  const field = FORMATION.slice(1).map((position, index) => player(index + 10, position, { shooting: 30, passing: 30, tackling: 30, stamina: 30 }));
  const lineup = pickLineup([player(1, "goalkeeper", { reflexes: 20 }), ...field, player(2, "goalkeeper", { reflexes: 40 })], nobody);
  expect(lineup[0]).toBe(2);
  expect(lineup).not.toContain(1);
});

test("the drink still active counts", () => {
  const coffee: Candidate["drink"] = { kind: "match", trait: "speed", level: 4 };
  const lineup = pickLineup([player(1, "goalkeeper"), { ...player(2, "goalkeeper"), drink: coffee }], nobody);
  expect(lineup[0]).toBe(2);
});

test("nobody plays twice, nobody is left out while a place is empty, and adding anyone never weakens the side", () => {
  const random = createRandom("line-ups");
  for (let round = 0; round < 500; round++) {
    const club = randomClub(random);
    const lineup = pickLineup(club, nobody);
    const ids = lineup.filter((id) => id !== null);
    expect(lineup).toHaveLength(11);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toHaveLength(Math.min(11, club.length));
    const joined = [...club, player(99, "forward")];
    expect(total(joined, pickLineup(joined, nobody))).toBeGreaterThanOrEqual(total(club, lineup) - 0.1);
  }
});

test("a wish is kept, even out of position, and the rest is filled automatically", () => {
  const club = [player(1, "goalkeeper", { reflexes: 90 }), player(2, "goalkeeper"), player(3, "forward")];
  const lineup = pickLineup(club, [2, ...nobody.slice(1, 10), 1]);
  expect(lineup[0]).toBe(2);
  expect(lineup[10]).toBe(1);
  expect(lineup).toContain(3);
});

test("a wish for someone who left, or already placed, is ignored", () => {
  const lineup = pickLineup([player(1, "goalkeeper"), player(2, "forward")], [77, 1, 1, ...nobody.slice(3)]);
  expect(lineup[1]).toBe(1);
  expect(lineup.filter((id) => id !== null).toSorted()).toEqual([1, 2]);
});

test("the places are those of the chosen formation", () => {
  const club = [1, 2, 3, 4, 5].map((id) => player(id, "midfielder"));
  const places = pickLineup(club, nobody, FORMATIONS["3-5-2"]).flatMap((id, place) => (id === null ? [] : [FORMATIONS["3-5-2"][place]]));
  expect(places).toEqual(Array.from({ length: 5 }, () => "midfielder"));
});

test("in another formation, wishes keep their position, and those without room are dropped", () => {
  const wishes = [1, 2, null, 3, 4, 5, null, null, 6, 7, 8];
  const moved = moveWishes(wishes, "4-3-3", "3-5-2");
  expect(moved).toHaveLength(11);
  const of = (position: Position) => moved.filter((_, place) => FORMATIONS["3-5-2"][place] === position).filter((id) => id !== null);
  expect([of("goalkeeper"), of("defender"), of("midfielder"), of("forward")]).toEqual([[1], [2, 3, 4], [5], [6, 7]]);
});

test("the gear helps in the position played, whatever the usual one", () => {
  const boots = { ...player(1, "forward"), outfit: { boots: "rabbit-slippers" } };
  // Two points for what finishes: the shooting of a forward, the dribbling of a defender.
  expect(worthIn(boots, "forward")).toBe(55);
  expect(worthIn(boots, "defender")).toBe(50.5);
});
