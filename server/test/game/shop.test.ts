import { expect, test } from "vitest";
import { FOODS } from "../../src/content/foods.ts";
import { ITEMS } from "../../src/content/items.ts";
import { foodEffect } from "../../src/game/food.ts";
import { itemPrice, resalePrice } from "../../src/game/gear.ts";
import { createRandom } from "../../src/game/random.ts";
import { drawShop } from "../../src/game/shop.ts";

const draw = (seed: string, level: number, owned: string[] = []) => drawShop(createRandom(seed), { level, owned });
const beginners = Object.keys(ITEMS).filter((id) => ITEMS[id]!.level === 1);

test("six different items that the player may buy, the same for the same day", () => {
  for (const level of [1, 3, 10]) {
    for (let day = 1; day <= 30; day++) {
      const items = draw(`${day}`, level);
      expect(new Set(items).size).toBe(6);
      for (const id of items) {
        expect(ITEMS[id]!.level).toBeLessThanOrEqual(level);
        expect(ITEMS[id]!.rarity).not.toBe("legendary");
      }
      expect(draw(`${day}`, level)).toEqual(items);
    }
  }
  expect(draw("1", 1)).not.toEqual(draw("2", 1));
});

test("what is already owned is not offered, and the shop shrinks when nearly everything is", () => {
  expect(draw("day", 1, beginners.slice(0, 8)).toSorted()).toEqual(beginners.slice(8).toSorted());
  expect(draw("day", 1, beginners.slice(0, 11))).toHaveLength(3);
  expect(draw("day", 1, beginners)).toEqual([]);
});

test("a famous player is not offered the beginners' rags", () => {
  for (let day = 1; day <= 30; day++) for (const id of draw(`${day}`, 10)) expect(ITEMS[id]!.level).toBeGreaterThanOrEqual(6);
});

test("resale gives 30% of the price, rounded down; a legendary item is not sold back", () => {
  for (const item of Object.values(ITEMS)) {
    const price = itemPrice(item);
    expect(resalePrice(item)).toBe(price === null ? null : Math.floor(price * 0.3));
  }
  expect(resalePrice(ITEMS["bin-bag"]!)).toBe(45);
});

test("a better food costs more and helps more", () => {
  const plain = foodEffect(FOODS["cold-chips"]!);
  const fancy = foodEffect(FOODS["volcano-curry"]!);
  expect(plain).toEqual({ price: 60, bonus: 0.1 });
  expect(fancy.price).toBeGreaterThan(plain.price);
  expect(fancy.bonus).toBeGreaterThan(plain.bonus);
});
