/** The legendary item of the week, the same for everybody. */
import { ITEMS } from "../content/items.ts";
import { dayAfter, parisTime } from "./day.ts";
import { seasonStart } from "./season.ts";

const LEGENDARY = Object.keys(ITEMS).filter((id) => ITEMS[id]!.rarity === "legendary");
const WEEK = 7 * 86_400_000;
/** Any Monday: weeks are counted from it. */
const FIRST = Date.parse("2027-01-04");

export function legendaryOf(now: Date): { item: string; until: Date } {
  const monday = seasonStart(now);
  const count = LEGENDARY.length;
  const week = Math.round((Date.parse(monday) - FIRST) / WEEK);
  return { item: LEGENDARY[((week % count) + count) % count]!, until: parisTime(dayAfter(monday, 7), 4) };
}
