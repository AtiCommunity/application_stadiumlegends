/** Plays 28 days, with and without gear: work and training alone have to keep everyone moving. */
import { expect, test } from "vitest";
import { ITEMS } from "../../src/content/items.ts";
import { itemPrice, outfitOf, resalePrice, totalSkills } from "../../src/game/gear.ts";
import { drawJobs } from "../../src/game/jobs.ts";
import { createRandom } from "../../src/game/random.ts";
import { SETTINGS } from "../../src/game/settings.ts";
import { drawShop } from "../../src/game/shop.ts";
import { SKILLS, STARTING_SKILLS, talent, talentPoints, type Skills } from "../../src/game/skills.ts";
import { trainingPrice } from "../../src/game/training.ts";
import { POSITIONS, type Position } from "../../src/look.ts";

const DAYS = 28;

/** One popularity level every three days, as a guess until matches exist. */
const famous = (day: number) => Math.min(10, 1 + Math.floor(day / 3));
const unknown = () => 1;

/**
 * The talent at the end of each day. The player trains what helps most for its price, and works to pay for it.
 * With a popularity `level`, they also buy the items of the day that help more than training for the same coins,
 * counting the pay lost while training, and sell what they replace.
 */
function play(position: Position, comes: (day: number) => boolean, level?: (day: number) => number) {
  const random = createRandom(position);
  const skills: Skills = { ...STARTING_SKILLS };
  let coins: number = SETTINGS.startingCoins;
  const evenings: { talent: number; energy: number; gear: number; bought: number }[] = [];
  let worn: string[] = [];
  let bought = 0;
  const points = (items: string[]) => talentPoints(totalSkills(skills, outfitOf(items)), position);
  for (let day = 1; day <= DAYS; day++) {
    let energy = comes(day) ? SETTINGS.energyPerDay : 0;
    const shop = level && comes(day) ? drawShop(random, { level: level(day), owned: worn }) : [];
    while (energy > 0) {
      const gain = (skill: (typeof SKILLS)[number]) =>
        (talentPoints({ ...skills, [skill]: skills[skill] + 1 }, position) - talentPoints(skills, position)) / trainingPrice(skills[skill], false);
      const best = SKILLS.toSorted((a, b) => gain(b) - gain(a))[0]!;
      const price = trainingPrice(skills[best], false);
      const lostPay = SETTINGS.training.energy * SETTINGS.jobs.coinsPerEnergy;
      const bargains = shop.map((id) => {
        const replaced = worn.find((other) => ITEMS[other]!.slot === ITEMS[id]!.slot);
        const outfit = [...worn.filter((other) => other !== replaced), id];
        const cost = itemPrice(ITEMS[id]!)!;
        const back = replaced ? resalePrice(ITEMS[replaced]!) ?? 0 : 0;
        return { id, outfit, cost, back, value: (points(outfit) - points(worn)) / (cost - back) };
      }).filter(({ id, value }) => !worn.includes(id) && value > gain(best) * price / (price + lostPay)).toSorted((a, b) => b.value - a.value);
      const bargain = bargains.find(({ cost }) => cost <= coins);
      // The shop changes tomorrow: saving only makes sense for what today's work can pay.
      const worthSaving = bargains.some(({ cost }) => cost <= coins + energy * SETTINGS.jobs.coinsPerEnergy);
      if (bargain) {
        coins += bargain.back - bargain.cost;
        worn = bargain.outfit;
        bought++;
      } else if (!worthSaving && coins >= price && energy >= SETTINGS.training.energy) {
        coins -= price;
        energy -= SETTINGS.training.energy;
        skills[best]++;
      } else {
        const offer = drawJobs(random, { level: level?.(day) ?? 1, managerBonus: 0 }).findLast((job) => job.energy <= energy);
        if (!offer) break;
        energy -= offer.energy;
        coins += offer.coins;
      }
    }
    evenings.push({ talent: talent(points(worn)), energy, gear: talent(points(worn) - points([])), bought });
  }
  return evenings;
}

const committed = () => true;
const occasional = (day: number) => day % 2 === 1;
const late = (day: number) => day >= 15;

test.each(POSITIONS)("everyone progresses every week: %s", (position) => {
  for (const [comes, firstWeek] of [[committed, 1], [occasional, 1], [late, 3]] as const) {
    const evenings = play(position, comes);
    for (let week = firstWeek; week <= 4; week++) {
      const before = week === 1 ? 50 : evenings[(week - 1) * 7 - 1]!.talent;
      expect(evenings[week * 7 - 1]!.talent, `week ${week}`).toBeGreaterThanOrEqual(before + 5);
    }
  }
});

test.each(POSITIONS)("the committed player never has more than twice the talent of the occasional one: %s", (position) => {
  for (const level of [undefined, unknown, famous]) {
    const other = play(position, occasional, level);
    play(position, committed, level).forEach((evening, index) => {
      expect(evening.talent, `day ${index + 1}`).toBeLessThanOrEqual(2 * other[index]!.talent);
    });
  }
});

test("no day ends with energy left and nothing to do", () => {
  for (const position of POSITIONS) for (const level of [undefined, unknown, famous]) {
    expect(play(position, committed, level).every(({ energy }) => energy === 0)).toBe(true);
  }
});

test.each(POSITIONS)("the shop is worth a visit from the first week, and training still matters most: %s", (position) => {
  for (const level of [unknown, famous]) for (const comes of [committed, occasional]) {
    const evenings = play(position, comes, level);
    expect(evenings[6]!.bought).toBeGreaterThan(0);
    expect(evenings[27]!.talent).toBeGreaterThan(play(position, comes)[27]!.talent);
    for (const { gear, talent: whole } of evenings) expect(gear).toBeLessThan(whole / 2);
  }
  expect(play(position, committed, famous)[13]!.bought).toBeGreaterThan(play(position, committed, famous)[6]!.bought);
});
