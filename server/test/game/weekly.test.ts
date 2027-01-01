import { expect, test } from "vitest";
import { ITEMS } from "../../src/content/items.ts";
import { legendaryOf } from "../../src/game/weekly.ts";

const week = (index: number) => legendaryOf(new Date(Date.UTC(2027, 0, 4 + 7 * index, 12)));

test("seven weeks for the seven legendary items, then the first one again", () => {
  const items = Array.from({ length: 7 }, (_, index) => week(index).item);
  expect(items.toSorted()).toEqual(Object.keys(ITEMS).filter((id) => ITEMS[id]!.rarity === "legendary").toSorted());
  expect(week(7).item).toBe(items[0]);
  expect(week(-1).item).toBe(items[6]);
});

test("the item changes on Monday at 04:00 in Paris, in winter and in summer", () => {
  for (const [before, after] of [["2027-01-11T02:59:59Z", "2027-01-11T03:00:00Z"], ["2027-07-05T01:59:59Z", "2027-07-05T02:00:00Z"]] as const) {
    const last = legendaryOf(new Date(before));
    expect(last.until).toEqual(new Date(after));
    expect(legendaryOf(new Date(after)).item).not.toBe(last.item);
  }
  // The clocks change on Sunday 28 March.
  expect(legendaryOf(new Date("2027-03-24T12:00:00Z")).until).toEqual(new Date("2027-03-29T02:00:00Z"));
});
