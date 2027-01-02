/** Plays 28 days, with and without gear: work and training alone have to keep everyone moving. */
import { expect, test } from "vitest";
import { dayAfter } from "../../src/game/day.ts";
import { clubBonus, UPGRADES, upgradePrice, type Levels } from "../../src/game/club.ts";
import { nextStreak, prizeCoins, spinWheel, WHEEL } from "../../src/game/daily.ts";
import { dishPoints, drawSnacks, foodOf, foodPrice } from "../../src/game/food.ts";
import { ITEMS } from "../../src/content/items.ts";
import { grownAt, itemOf, itemPrice, outfitOf, resalePrice, totalSkills } from "../../src/game/gear.ts";
import { drawJobs } from "../../src/game/jobs.ts";
import { matchReward } from "../../src/game/grades.ts";
import { FORMATION } from "../../src/game/formation.ts";
import { playMatch, type Lineup } from "../../src/game/match.ts";
import { popularityLevel } from "../../src/game/popularity.ts";
import { createRandom } from "../../src/game/random.ts";
import { SETTINGS } from "../../src/game/settings.ts";
import { drawShop } from "../../src/game/shop.ts";
import { SKILL_OF, STARTING_SKILLS, WEIGHTS, talent, talentPoints, type Skill, type Skills } from "../../src/game/skills.ts";
import { strength } from "../../src/game/strength.ts";
import { comboAfter, comboHundredths, drawSession, drawTrainings, nextInCombo, trainingEnergy, trainingThousandths } from "../../src/game/training.ts";
import { POSITIONS, type Position } from "../../src/look.ts";

const DAYS = 28;
const MONDAY = "2027-01-04";

const MATCHES_PER_DAY = 4;

/** What a player works on each day they come: one long job, overnight. */
const NIGHT = 10;

/** One for each slot. */
const LEGENDS = Object.keys(ITEMS).filter((id) => ITEMS[id]!.rarity === "legendary");

/** What the members of a club give it, as a share of what they earn. */
const DONATED = 0.2;

/**
 * The talent at the end of each day. Every visit brings a spin of the wheel. Of the three trainings offered, the player, who knows the combo of the position, takes the one that helps most for its energy until none is left, then works `hours`.
 * With a `club`, they also play four matches a day from their arrival on, present or not, among players worth 80% to
 * 120% of them. They buy the items and the dishes that help most for their price, and sell what they replace. With `members`, they all do the same, give a part of what they earn,
 * and their club buys the cheapest upgrade. Each `career` has its own luck.
 */
function play(position: Position, comes: (day: number) => boolean, club = false, members = 0, career = "", hours = NIGHT) {
  const random = createRandom(position + career);
  const skills: Skills = { ...STARTING_SKILLS };
  let coins: number = SETTINGS.startingCoins;
  const evenings: { talent: number; trained: number; gear: number; legends: number; bought: number; level: number; upgrades: Levels }[] = [];
  const levels: Levels = { stadium: 0, coach: 0, manager: 0 };
  let clubCoins = 0;
  const parts: Partial<Skills> = {};
  let combo: { last: Skill | null; count: number } = { last: null, count: 0 };
  let worn: string[] = [];
  let bought = 0;
  const eaten: Partial<Skills> = {};
  let popularity = 0;
  let arrived = false;
  let energy: number = SETTINGS.energyPerDay;
  /** The hours of the day before without rest. */
  let busy = 0;
  let streak = 0;
  let lastVisit = "";
  const offers = (wanted: Skill | null) => drawTrainings(random, position, wanted).map((skill) => {
    const session = drawSession(random, popularityLevel(popularity));
    return { skill, ...session, energy: trainingEnergy(skill, session.minutes, clubBonus("coach", levels.coach)) };
  });
  type Offer = ReturnType<typeof offers>[number];
  let trainings = offers(null);
  const points = (items: string[]) => talentPoints(totalSkills(skills, outfitOf(items), position), position);
  for (let day = 1; day <= DAYS; day++) {
    energy = Math.min(SETTINGS.energyPerDay, energy + SETTINGS.energyPerDay * (1 - busy / 24));
    busy = 0;
    arrived ||= comes(day);
    if (comes(day)) {
      streak = nextStreak(lastVisit, streak, dayAfter(MONDAY, day))!;
      lastVisit = dayAfter(MONDAY, day);
      const { prize } = WHEEL[spinWheel(random)]!;
      if (prize === "coins" || prize === "purse") coins += prizeCoins(prize, popularityLevel(popularity));
      if (prize === "popularity") popularity += SETTINGS.daily.popularity;
    }
    const level = popularityLevel(popularity);
    // The shop changes every ten hours: two of its selections are seen in a day.
    const first = club && comes(day) ? drawShop(random, { level, owned: worn }) : [];
    const shop = [...first, ...(club && comes(day) ? drawShop(random, { level, owned: [...worn, ...first] }) : [])];
    const snacks = club && comes(day) ? drawSnacks(random, { level }) : [];
    let donated = 0;
    let trained = 0;
    let hoursLeft = comes(day) ? hours : 0;
    for (;;) {
      const gain = ({ skill, minutes, energy: cost }: Offer) => {
        const bonus = comboHundredths(comboAfter(position, combo, skill)) / 100;
        return WEIGHTS[position][skill]! * trainingThousandths(skills[skill] + (parts[skill] ?? 0) / 1000, trainingEnergy(skill, minutes), bonus) / cost;
      };
      const best = comes(day) ? trainings.filter((offer) => offer.energy <= energy).toSorted((a, b) => gain(b) - gain(a))[0] : undefined;
      const bargains = shop.filter((id) => itemPrice(itemOf(id)!) !== null).map((id) => {
        const replaced = worn.find((other) => itemOf(other)!.slot === itemOf(id)!.slot);
        const outfit = [...worn.filter((other) => other !== replaced), id];
        const cost = itemPrice(itemOf(id)!)!;
        const back = replaced ? resalePrice(itemOf(replaced)!) : 0;
        const better = points(outfit) - points(worn);
        return { outfit, cost, back, better, value: better / Math.max(1, cost - back) };
      }).filter(({ better }) => better > 0).toSorted((a, b) => b.value - a.value);
      const bargain = bargains.find(({ cost }) => cost <= coins);
      const dishes = snacks.flatMap((id) => {
        const food = foodOf(id)!;
        if (food.kind !== "dish") return [];
        const cost = foodPrice(food, position, eaten);
        return [{ dish: food, cost, value: WEIGHTS[position][SKILL_OF[position][food.trait]]! * dishPoints(food) / cost }];
      }).toSorted((a, b) => b.value - a.value);
      const meal = dishes.find(({ cost, value }) => cost <= coins && value > (bargain?.value ?? 0));
      if (meal) {
        coins -= meal.cost;
        const skill = SKILL_OF[position][meal.dish.trait];
        skills[skill] += dishPoints(meal.dish);
        eaten[skill] = (eaten[skill] ?? 0) + dishPoints(meal.dish);
      } else if (bargain) {
        coins += bargain.back - bargain.cost;
        worn = bargain.outfit;
        bought++;
      } else if (best) {
        const { skill, minutes } = best;
        combo = { last: skill, count: comboAfter(position, combo, skill) };
        const level = skills[skill] * 1000 + (parts[skill] ?? 0);
        const after = level + trainingThousandths(level / 1000, trainingEnergy(skill, minutes), comboHundredths(combo.count) / 100);
        skills[skill] = Math.floor(after / 1000);
        parts[skill] = after % 1000;
        coins += best.coins;
        energy -= best.energy;
        busy += minutes / 60;
        trained++;
        trainings = offers(nextInCombo(position, skill));
      } else {
        if (hoursLeft === 0) break;
        const pay = Math.max(...drawJobs(random, { level, managerBonus: clubBonus("manager", levels.manager) }).map(({ coinsPerHour }) => coinsPerHour)) * hoursLeft;
        busy += hoursLeft;
        popularity += SETTINGS.jobs.popularityPerHour * hoursLeft;
        hoursLeft = 0;
        combo = { last: null, count: 0 };
        const given = members && Math.round(pay * DONATED);
        coins += pay - given;
        donated += given;
      }
    }
    for (let match = 0; club && arrived && match < MATCHES_PER_DAY; match++) {
      const own = strength(totalSkills(skills, outfitOf(worn), position), position, null);
      const team = (): Lineup => ({ players: FORMATION.map((other) => ({ name: "", position: other, strength: own * (0.8 + 0.4 * random()) })) });
      const [home, away] = [team(), team()];
      const place = FORMATION.indexOf(position);
      home.players[place]!.strength = own;
      const { score: [scored, conceded], grades } = playMatch(home, away, `${position}${career} ${day} ${match}`);
      const reward = matchReward(grades[0][place]!, scored > conceded ? "win" : scored < conceded ? "loss" : "draw");
      const given = members && Math.round(reward.coins * DONATED);
      coins += reward.coins - given;
      donated += given;
      popularity += reward.popularity;
    }
    clubCoins += donated * members;
    for (;;) {
      const cheapest = UPGRADES.toSorted((a, b) => levels[a] - levels[b])[0]!;
      const price = upgradePrice(levels[cheapest]);
      if (price === null || price > clubCoins) break;
      clubCoins -= price;
      levels[cheapest]++;
    }
    evenings.push({ talent: talent(points(worn)), trained, gear: talent(points(worn) - points([])), legends: talent(points(LEGENDS.map((id) => grownAt(id, popularityLevel(popularity)))) - points([])), bought, level: popularityLevel(popularity), upgrades: { ...levels } });
  }
  return evenings;
}

const committed = () => true;
const occasional = (day: number) => day % 2 === 1;
const late = (day: number) => day >= 15;

test.each(POSITIONS)("everyone progresses every week: %s", (position) => {
  for (const club of [false, true]) for (const [comes, firstWeek] of [[committed, 1], [occasional, 1], [late, 3]] as const) {
    const evenings = play(position, comes, club);
    for (let week = firstWeek; week <= 4; week++) {
      const before = week === 1 ? 50 : evenings[(week - 1) * 7 - 1]!.talent;
      expect(evenings[week * 7 - 1]!.talent, `week ${week}`).toBeGreaterThanOrEqual(before + 5);
    }
  }
});

test.each(POSITIONS)("the committed player never has more than twice the talent of the occasional one: %s", (position) => {
  for (const club of [false, true]) {
    const other = play(position, occasional, club);
    play(position, committed, club).forEach((evening, index) => {
      expect(evening.talent, `day ${index + 1}`).toBeLessThanOrEqual(2 * other[index]!.talent);
    });
  }
});

test("there is always energy left to train", () => {
  for (const position of POSITIONS) for (const club of [false, true]) {
    const evenings = play(position, committed, club);
    for (let week = 0; week < 4; week++) {
      const trainings = evenings.slice(week * 7, (week + 1) * 7).reduce((sum, { trained }) => sum + trained, 0);
      expect(trainings, `week ${week + 1}`).toBeGreaterThanOrEqual(10);
    }
  }
});

// Twice the work is worth far less than twice the talent.
test.each(POSITIONS)("working day and night is no decisive advantage: %s", (position) => {
  for (const club of [false, true]) {
    const nights = play(position, committed, club);
    play(position, committed, club, 0, "", 2 * NIGHT).forEach((evening, index) => {
      expect(evening.talent, `day ${index + 1}`).toBeLessThanOrEqual(1.6 * nights[index]!.talent);
    });
  }
});

test.each(POSITIONS)("the shop is worth a visit from the first week, and never replaces training: %s", (position) => {
  for (const comes of [committed, occasional]) {
    const evenings = play(position, comes, true);
    expect(evenings[6]!.bought).toBeGreaterThan(0);
    expect(evenings[27]!.talent).toBeGreaterThan(play(position, comes)[27]!.talent);
    // Around half for a defender who comes every other day, a little more or less with the luck of the shop.
    for (const { gear, talent: whole } of evenings) expect(gear / whole).toBeLessThan(0.6);
  }
  // An unlucky shop can leave one career without a purchase for a week: most are not.
  const careers = Array.from({ length: 9 }, (_, index) => play(position, committed, true, 0, ` ${index}`));
  expect(careers.filter((evenings) => evenings[13]!.bought > evenings[6]!.bought).length).toBeGreaterThan(careers.length / 2);
});

test.each(POSITIONS)("a full set of legendary items, months of stars, is a treasure that never replaces training: %s", (position) => {
  const { talent: whole, gear, legends } = play(position, committed, true)[27]!;
  expect(legends).toBeGreaterThan(1.25 * gear);
  expect(legends / (whole - gear + legends)).toBeLessThan(0.5);
});

test.each(POSITIONS)("fame comes early, and its last level takes most of a season: %s", (position) => {
  const careers = Array.from({ length: 9 }, (_, index) => play(position, committed, true, 0, ` ${index}`).map(({ level }) => level));
  for (const levels of careers) {
    expect(levels[0]).toBeGreaterThan(1);
    expect(levels[6]).toBeGreaterThanOrEqual(4);
  }
  // A lucky goalkeeper can get there a few days early: most do not.
  expect(careers.filter((levels) => levels[23]! < 10).length).toBeGreaterThan(careers.length / 2);
});

test.each([1, 5, 18])("a club of %i buys upgrades all season, without letting its members run away", (members) => {
  for (const position of POSITIONS) {
    const evenings = play(position, committed, true, members);
    const other = play(position, occasional, true, members);
    for (let week = 1; week <= 4; week++) {
      expect(evenings[week * 7 - 1]!.talent, `week ${week}`).toBeGreaterThanOrEqual((evenings[(week - 1) * 7 - 1]?.talent ?? 50) + 5);
    }
    evenings.forEach(({ talent: whole }, index) => expect(whole, `day ${index + 1}`).toBeLessThanOrEqual(2 * other[index]!.talent));
    const { upgrades } = evenings[27]!;
    expect(upgrades.stadium).toBeGreaterThan(0);
    for (const upgrade of UPGRADES) expect(upgrades[upgrade]).toBeLessThan(SETTINGS.club.upgrades.maxLevel);
    expect(evenings[20]!.level).toBeLessThan(10);
  }
});
