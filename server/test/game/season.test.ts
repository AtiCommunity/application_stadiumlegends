import { expect, test } from "vitest";
import { moves, pairs, pointsOf, ROUNDS, seasonEnd, seasonStart, sortTable, zone, type Standing } from "../../src/game/season.ts";
import { fictionalLevel } from "../../src/game/fiction.ts";

const SLOTS = Array.from({ length: 16 }, (_, slot) => slot);
const standing = (slot: number, changes: Partial<Standing> = {}): Standing => ({ slot, played: 0, won: 0, drawn: 0, lost: 0, scored: 0, conceded: 0, ...changes });

test("a season starts on a Monday at 04:00 in Paris, and lasts 28 days across a clock change", () => {
  expect(seasonStart(new Date("2027-01-04T02:59:59Z"))).toBe("2026-12-28");
  expect(seasonStart(new Date("2027-01-04T03:00:00Z"))).toBe("2027-01-04");
  expect(seasonStart(new Date("2027-01-10T22:00:00Z"))).toBe("2027-01-04");
  expect(seasonEnd("2027-01-04")).toEqual(new Date("2027-02-01T03:00:00Z"));
  // Summer time begins on 28 March 2027.
  expect(seasonEnd("2027-03-01")).toEqual(new Date("2027-03-29T02:00:00Z"));
});

test("in 105 rounds, every club plays once a round, meets each other seven times, and is at home 52 or 53 times", () => {
  expect(ROUNDS).toBe(105);
  const met = new Map<string, number>();
  const home = new Map<number, number>();
  for (let round = 0; round < ROUNDS; round++) {
    expect(pairs(round).flat().toSorted((a, b) => a - b)).toEqual(SLOTS);
    for (const [host, visitor] of pairs(round)) {
      const key = [host, visitor].toSorted((a, b) => a - b).join();
      met.set(key, (met.get(key) ?? 0) + 1);
      home.set(host, (home.get(host) ?? 0) + 1);
    }
  }
  expect(met.size).toBe(120);
  expect(new Set(met.values())).toEqual(new Set([7]));
  for (const slot of SLOTS) expect([52, 53]).toContain(home.get(slot));
});

test("the same two clubs never meet twice in a row, and nobody stays home or away for long", () => {
  for (let round = 1; round < ROUNDS; round++) {
    const before = new Set(pairs(round - 1).map((pair) => pair.toSorted((a, b) => a - b).join()));
    expect(pairs(round).some((pair) => before.has(pair.toSorted((a, b) => a - b).join()))).toBe(false);
  }
  for (const slot of SLOTS) {
    const places = Array.from({ length: ROUNDS }, (_, round) => (pairs(round).some(([host]) => host === slot) ? "H" : "A")).join("");
    expect(places).not.toMatch(/H{5}|A{5}/);
  }
});

test("a table is sorted by points, goal difference, goals scored, then the oldest place", () => {
  const table = [
    standing(0),
    standing(1),
    standing(2, { won: 1, scored: 1 }),
    standing(3, { drawn: 2, scored: 9, conceded: 9 }),
    standing(4, { won: 1, scored: 3, conceded: 2 }),
    standing(5, { drawn: 3 }),
    standing(6, { won: 1, scored: 5, conceded: 1 }),
  ];
  expect(pointsOf(table[3]!)).toBe(2);
  expect(sortTable(table).map(({ slot }) => slot)).toEqual([6, 4, 2, 5, 3, 0, 1]);
});

test("nobody goes up from level 1 or down from the last level", () => {
  const zones = (level: number, levels: number) => SLOTS.map((index) => zone(level, levels, index + 1));
  const [up, stay, down] = [["up", "up"], Array(10).fill(null), Array(4).fill("down")];
  expect(zones(1, 3)).toEqual([null, null, ...stay!, ...down!]);
  expect(zones(2, 3)).toEqual([...up!, ...stay!, ...down!]);
  expect(zones(3, 3)).toEqual([...up!, ...stay!, ...Array(4).fill(null)]);
  expect(zones(1, 1)).toEqual(Array(16).fill(null));
});

test.each([1, 2, 3, 4])("after the promotions of %i levels, every place has one club again", (levels) => {
  const tables = new Map<string, number[]>();
  for (let level = 1; level <= levels; level++) {
    for (let division = 1; division <= 2 ** (level - 1); division++) tables.set(`${level}.${division}`, SLOTS.toReversed());
  }
  const all = moves(tables, levels);
  expect(all).toHaveLength((2 ** (levels - 1) - 1) * 8);
  const key = ({ level, division, slot }: { level: number; division: number; slot: number }) => `${level}.${division}.${slot}`;
  expect(all.map(({ from }) => key(from)).toSorted()).toEqual(all.map(({ to }) => key(to)).toSorted());
  expect(new Set(all.map(({ from }) => key(from))).size).toBe(all.length);
  for (const { from, to } of all) {
    expect(Math.abs(from.level - to.level)).toBe(1);
    // Slots are in reverse order of the ranks here.
    expect(zone(from.level, levels, 16 - from.slot)).toBe(to.level < from.level ? "up" : "down");
  }
});

test("a league exchanges with the two that are below it", () => {
  const tables = new Map([["1.1", SLOTS], ["2.1", SLOTS], ["2.2", SLOTS]]);
  const from = moves(tables, 2).filter(({ to }) => to.level === 1).map(({ from: { division, slot }, to }) => [division, slot, to.slot]);
  expect(from).toEqual([[1, 0, 12], [1, 1, 13], [2, 0, 14], [2, 1, 15]]);
});

test("fictional players are worth 40% to 120% of the median, and a higher level is never weaker", () => {
  for (const levels of [1, 2, 3, 5]) {
    let above = 1.2;
    for (let level = 1; level <= levels; level++) {
      const [best, worst] = [fictionalLevel(level, levels, 1), fictionalLevel(level, levels, 0)];
      expect(best).toBeCloseTo(above);
      expect(worst).toBeLessThan(best);
      above = worst;
    }
    expect(above).toBeCloseTo(0.4);
  }
});
