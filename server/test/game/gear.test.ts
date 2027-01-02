import { expect, test } from "vitest";
import { FOODS } from "../../src/content/foods.ts";
import { ITEMS } from "../../src/content/items.ts";
import { itemBonus, itemPrice, SLOTS, totalSkills, type Item } from "../../src/game/gear.ts";
import { POSITIONS } from "../../src/look.ts";
import { SKILL_OF, SKILLS, SKILLS_OF, STARTING_SKILLS } from "../../src/game/skills.ts";

const items = Object.values(ITEMS);
const total = (item: Item) => Object.values(itemBonus(item, "forward")).reduce((sum, points) => sum + points, 0);

test.each(SLOTS)("%s: 7 items for coins, two of them for beginners, and 1 legendary", (slot) => {
  const own = items.filter((item) => item.slot === slot);
  expect(own).toHaveLength(8);
  expect(own.filter((item) => item.rarity === "legendary")).toHaveLength(1);
  expect(own.filter((item) => item.rarity !== "legendary" && item.level === 1)).toHaveLength(2);
});

test.each(POSITIONS)("an item helps one or two skills, by whole points: %s", (position) => {
  for (const item of items) {
    const bonus = Object.entries(itemBonus(item, position));
    expect([1, 2]).toContain(bonus.length);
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
    expect(total(item(level, "legendary"))).toBeLessThanOrEqual(total(item(level, "dodgy")));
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
