import { expect, test } from "vitest";
import { FOODS } from "../../src/content/foods.ts";
import { ITEMS } from "../../src/content/items.ts";
import { foodEffect } from "../../src/game/food.ts";
import { itemPrice, resalePrice } from "../../src/game/gear.ts";
import { createRandom } from "../../src/game/random.ts";
import { drawShop, renewalAfter } from "../../src/game/shop.ts";

const draw = (seed: string, level: number, owned: string[] = []) => drawShop(createRandom(seed), { level, owned });
const beginners = Object.keys(ITEMS).filter((id) => ITEMS[id]!.level === 1);

test("eight different items that the player may buy, the same for the same draw", () => {
  for (const level of [1, 3, 10]) {
    for (let day = 1; day <= 30; day++) {
      const items = draw(`${day}`, level);
      expect(new Set(items).size).toBe(8);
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

test("the shop changes every ten hours, at the same hours for a player who comes back late", () => {
  const until = new Date("2027-01-04T12:00:00Z");
  const after = (now: string) => renewalAfter(until, new Date(now)).toISOString();
  expect(after("2027-01-04T12:00:00Z")).toBe("2027-01-04T22:00:00.000Z");
  expect(after("2027-01-04T21:59:59Z")).toBe("2027-01-04T22:00:00.000Z");
  expect(after("2027-01-06T12:30:00Z")).toBe("2027-01-06T14:00:00.000Z");
});

test("other items than those just seen, as long as there are enough", () => {
  const seen = drawShop(createRandom("first"), { level: 10, owned: [] });
  const others = drawShop(createRandom("second"), { level: 10, owned: [], seen });
  expect(others).toHaveLength(8);
  expect(others.filter((item) => seen.includes(item))).toEqual([]);
  // Two are left out of ten: six come back.
  const few = [...seen, ...others.slice(0, 2)];
  const owned = Object.keys(ITEMS).filter((item) => !few.includes(item));
  const again = drawShop(createRandom("third"), { level: 10, owned, seen });
  expect(new Set(again).size).toBe(8);
  expect(again).toEqual(expect.arrayContaining(others.slice(0, 2)));
});
