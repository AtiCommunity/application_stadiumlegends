/** Plays 28 days without any gear: work and training alone have to keep everyone moving. */
import { expect, test } from "vitest";
import { drawJobs } from "../../src/game/jobs.ts";
import { createRandom } from "../../src/game/random.ts";
import { SETTINGS } from "../../src/game/settings.ts";
import { SKILLS, STARTING_SKILLS, talent, talentPoints, type Skills } from "../../src/game/skills.ts";
import { trainingPrice } from "../../src/game/training.ts";
import { POSITIONS, type Position } from "../../src/look.ts";

const DAYS = 28;

/** The talent at the end of each day. The player trains what helps most for its price, and works to pay for it. */
function play(position: Position, comes: (day: number) => boolean) {
  const random = createRandom(position);
  const skills: Skills = { ...STARTING_SKILLS };
  let coins: number = SETTINGS.startingCoins;
  const evenings: { talent: number; energy: number }[] = [];
  for (let day = 1; day <= DAYS; day++) {
    let energy = comes(day) ? SETTINGS.energyPerDay : 0;
    while (energy > 0) {
      const gain = (skill: (typeof SKILLS)[number]) =>
        (talentPoints({ ...skills, [skill]: skills[skill] + 1 }, position) - talentPoints(skills, position)) / trainingPrice(skills[skill], false);
      const best = SKILLS.toSorted((a, b) => gain(b) - gain(a))[0]!;
      const price = trainingPrice(skills[best], false);
      if (coins >= price && energy >= SETTINGS.training.energy) {
        coins -= price;
        energy -= SETTINGS.training.energy;
        skills[best]++;
      } else {
        const offer = drawJobs(random, { level: 1, managerBonus: 0 }).findLast((job) => job.energy <= energy);
        if (!offer) break;
        energy -= offer.energy;
        coins += offer.coins;
      }
    }
    evenings.push({ talent: talent(talentPoints(skills, position)), energy });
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
  const other = play(position, occasional);
  play(position, committed).forEach((evening, index) => {
    expect(evening.talent, `day ${index + 1}`).toBeLessThanOrEqual(2 * other[index]!.talent);
  });
});

test("no day ends with energy left and nothing to do", () => {
  for (const position of POSITIONS) expect(play(position, committed).every(({ energy }) => energy === 0)).toBe(true);
});

