import { expect, test } from "vitest";
import { FOODS } from "../../src/content/foods.ts";
import { ITEMS } from "../../src/content/items.ts";
import { grownAt, itemBonus, itemOf, itemPrice, itemsAt, keptAs, outfitOf, resalePrice, SLOTS, totalSkills, type Item } from "../../src/game/gear.ts";
import { payAt } from "../../src/game/jobs.ts";
import { POSITIONS, type Position } from "../../src/look.ts";
import { SKILL_OF, SKILLS, SKILLS_OF, STARTING_SKILLS, talentPoints } from "../../src/game/skills.ts";

const items = Object.values(ITEMS);
const total = (item: Item) => Object.values(itemBonus(item, "forward")).reduce((sum, points) => sum + points, 0);

test.each(SLOTS)("%s: 7 items for coins, two of them for beginners, and 1 legendary", (slot) => {
  const own = items.filter((item) => item.slot === slot);
  expect(own).toHaveLength(8);
  expect(own.filter((item) => item.rarity === "legendary")).toHaveLength(1);
  expect(own.filter((item) => item.rarity !== "legendary" && item.level === 1)).toHaveLength(2);
});

test.each(POSITIONS)("an item helps one or two skills, a legendary one all five, by whole points: %s", (position) => {
  for (const item of items) {
    const bonus = Object.entries(itemBonus(item, position));
    expect(item.rarity === "legendary" ? [5] : [1, 2]).toContain(bonus.length);
    for (const [skill, points] of bonus) {
      expect(SKILLS_OF[position]).toContain(skill);
      expect(Number.isInteger(points) && points > 0).toBe(true);
    }
  }
});

test.each(POSITIONS)("beginners can buy something for every skill: %s", (position) => {
  const helped = new Set(items.filter((item) => item.level === 1 && item.rarity !== "legendary").flatMap((item) => Object.keys(itemBonus(item, position))));
  expect(helped.size).toBe(SKILLS_OF[position].length);
});

test("a better level never gives less nor costs less; dodgy items give more", () => {
  const item = (level: number, rarity: Item["rarity"]): Item => ({ slot: "head", level, rarity, traits: ["finishing", "vision"] });
  for (let level = 1; level <= 10; level++) {
    expect(total(item(level, "dodgy"))).toBeGreaterThan(total(item(level, "plain")));
    if (level === 1) continue;
    expect(total(item(level, "plain"))).toBeGreaterThan(total(item(level - 1, "plain")));
    expect(itemPrice(item(level, "plain"))!).toBeGreaterThan(itemPrice(item(level - 1, "plain"))!);
  }
});

test("a legendary item has no price in coins", () => {
  for (const item of items) expect(itemPrice(item) === null).toBe(item.rarity === "legendary");
});

test("the outfit adds its bonuses, and an item that left the game adds nothing", () => {
  const [id, item] = Object.entries(ITEMS).find(([, { slot }]) => slot === "boots")!;
  const skills = totalSkills(STARTING_SKILLS, { boots: id, head: "gone" }, "defender");
  for (const skill of SKILLS) expect(skills[skill]).toBe(10 + (itemBonus(item, "defender")[skill] ?? 0));
  expect(STARTING_SKILLS.shooting).toBe(10);
});

test("two dishes and a drink for every skill of each position, and two drinks for work", () => {
  const foods = Object.values(FOODS);
  for (const position of POSITIONS) for (const skill of SKILLS_OF[position]) {
    const own = foods.filter((food) => "trait" in food && SKILL_OF[position][food.trait] === skill).map(({ kind, level }) => `${kind} ${level}`);
    expect(own.toSorted()).toEqual(["dish 1", "dish 4", "match 1"]);
  }
  for (const kind of ["pay", "speed"]) expect(foods.filter((food) => food.kind === kind).map(({ level }) => level)).toEqual([1, 4]);
});

test("above level 10 every item comes back better, ten levels later, and there is always a next time", () => {
  for (const id of ["bin-bag+0", "bin-bag+x", "gone+1", "wire-halo+1", "bin-bag+99999"]) expect(itemOf(id), id).toBeNull();
  expect(itemOf("bin-bag+2")).toEqual({ ...ITEMS["bin-bag"], level: 21 });
  expect(outfitOf(["bin-bag+2"])).toEqual({ shirt: "bin-bag+2" });
  expect(totalSkills(STARTING_SKILLS, { shirt: "bin-bag+2" }, "forward").stamina).toBe(10 + 89);
  expect(itemsAt(10)).toEqual(Object.entries(ITEMS));
  for (const level of [11, 20, 35, 100]) {
    const there = itemsAt(level);
    expect(there).toHaveLength(items.length);
    for (const [id, item] of there) {
      expect(itemOf(id)).toEqual(item);
      if (item.rarity !== "legendary") expect(level - item.level, id).toBeLessThan(10);
      expect(item.level).toBeLessThanOrEqual(level);
    }
  }
});

test("above level 10 an item always costs as many hours of work", () => {
  const hours = (level: number) => itemPrice({ slot: "head", level, rarity: "plain", traits: ["finishing"] })! / payAt(level);
  for (const level of [11, 15, 30, 100]) expect(hours(level) / hours(10)).toBeCloseTo(1, 2);
});

test("the gear keeps its share of the skills, which grow like the square of the popularity level", () => {
  const best = (level: number) => total({ slot: "head", level, rarity: "plain", traits: ["finishing"] });
  expect([10, 20, 30, 50].map(best)).toEqual([20, 80, 180, 500]);
  for (let level = 2; level < 60; level++) expect(best(level)).toBeGreaterThan(best(level - 1));
});

/** What these items add to the talent of a player without any skill, as the rankings count it. */
const worthOf = (outfit: readonly string[], position: Position) =>
  talentPoints(totalSkills(STARTING_SKILLS, outfitOf(outfit), position), position) - talentPoints(STARTING_SKILLS, position);

test.each(POSITIONS)("a legendary item grows with its owner, and beats all that is sold for its slot by a quarter at any level: %s", (position) => {
  for (const [id, { slot, level: first }] of Object.entries(ITEMS).filter(([, { rarity }]) => rarity === "legendary")) {
    let before = 0;
    for (let level = 1; level <= 120; level++) {
      const own = worthOf([grownAt(id, level)], position);
      const sold = itemsAt(level).filter(([, item]) => item.slot === slot && item.rarity !== "legendary").map(([other]) => worthOf([other], position));
      expect(own, `${id} at ${level}`).toBeGreaterThanOrEqual(1.25 * Math.max(...sold));
      expect(own, `${id} at ${level}`)[level > first ? "toBeGreaterThan" : "toBeGreaterThanOrEqual"](before);
      before = own;
    }
  }
});

test("a legendary item carries the level of its owner, never below its own; the others stay as they are", () => {
  expect([1, 3, 4, 37].map((level) => grownAt("wire-halo", level))).toEqual(["wire-halo", "wire-halo", "wire-halo+4", "wire-halo+37"]);
  expect(itemOf("wire-halo+37")).toEqual({ ...ITEMS["wire-halo"], level: 37 });
  expect([grownAt("bin-bag+2", 37), grownAt("gone", 37)]).toEqual(["bin-bag+2", "gone"]);
  // A player keeps the item, not its level of the moment.
  expect(["wire-halo+37", "wire-halo", "bin-bag+2", "gone+2", "constructor"].map(keptAs)).toEqual(["wire-halo", "wire-halo", "bin-bag+2", "gone+2", "constructor"]);
});

test("a legendary item is sold back for more as it grows, like a plain one of its level", () => {
  for (const level of [4, 10, 37, 100]) expect(resalePrice(itemOf(grownAt("wire-halo", level))!)).toBe(Math.floor(itemPrice({ ...ITEMS["bin-bag"]!, level })! * 0.3));
});
