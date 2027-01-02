import type { Position } from "../look.ts";
import { payAt } from "./jobs.ts";
import { SETTINGS } from "./settings.ts";
import { SKILLS_OF, type Skill } from "./skills.ts";

export interface TrainingOffer {
  skill: Skill;
  minutes: number;
  energy: number;
  /** Training pays a little. */
  coins: number;
  level: number;
  /** What it gives, without the combo: whole points, one at least. */
  points: number;
  /** Now and then, one of the offers brings a star. */
  stars: number;
}

/** What a training of this much energy adds to a skill, in thousandths of a point: fewer and fewer as it grows. `bonus`: 0.1 gives 10% more. */
export function trainingThousandths(level: number, energy: number, bonus = 0): number {
  const { gains, effort } = SETTINGS.training;
  let left = energy / 10 * (1 + effort * (energy - 10)) * (1 + bonus);
  let reached = level;
  for (const { below, points } of gains) {
    if (reached >= below) continue;
    const gained = Math.min(points * left, below - reached);
    reached += gained;
    left -= gained / points;
    if (left <= 0) break;
  }
  return Math.round((reached - level) * 1000);
}

/** A training gives whole points, one at least. What is left over, unseen, counts for the next one in this skill: nothing is lost in the long run. */
export function wholePoints(left: number, thousandths: number): { points: number; left: number } {
  const total = left + thousandths;
  const points = Math.max(1, Math.floor(total / 1000));
  return { points, left: Math.max(0, total - points * 1000) };
}

/** `saved`: 0.1 costs 10% less. */
export const trainingEnergy = (skill: Skill, minutes: number, saved = 0): number =>
  Math.round(100 * minutes * SETTINGS.training.energyPerMinute * (skill === "stamina" ? SETTINGS.training.staminaEnergy : 1) * (1 - saved)) / 100;

/** How long a training lasts, and what it pays at this popularity level. */
export const drawSession = (random: () => number, level: number): { minutes: number; coins: number } => {
  const { sessions, payShare } = SETTINGS.training;
  const { minutes, coins } = sessions[Math.floor(random() * sessions.length)]!;
  return { minutes, coins: Math.round(coins * (1 + payShare * (payAt(level) - 1))) };
};

/** Which of the offers brings a star, if any. */
export const drawStar = (random: () => number): number | null =>
  random() < SETTINGS.training.starChance ? Math.floor(random() * SETTINGS.training.offers) : null;

/** The skills that can be trained now: different ones of this position, in their usual order, `wanted` always among them. */
export function drawTrainings(random: () => number, position: Position, wanted: Skill | null = null): Skill[] {
  const left: Skill[] = [...SKILLS_OF[position]];
  while (left.length > SETTINGS.training.offers) left.splice(Math.floor(random() * left.length), 1);
  if (wanted === null || left.includes(wanted)) return left;
  left[Math.floor(random() * left.length)] = wanted;
  return SKILLS_OF[position].filter((skill) => left.includes(skill));
}

/** The order that makes a combo: after the last skill comes the first one again. Players have to find it. */
const COMBOS: Record<Position, readonly Skill[]> = {
  goalkeeper: ["reflexes", "stamina", "clearances", "close_shots"],
  defender: ["tackling", "passing", "stamina", "interceptions"],
  midfielder: ["passing", "shooting", "stamina", "interceptions"],
  forward: ["shooting", "stamina", "sprint", "heading"],
};

/** The skill that continues a combo after `last`. Null when none does. */
export function nextInCombo(position: Position, last: Skill | null): Skill | null {
  const order = COMBOS[position];
  const place = last === null ? -1 : order.indexOf(last);
  return place < 0 ? null : order[(place + 1) % order.length]!;
}

/** How many links the combo has once `skill` is trained. Zero: this skill is in no combo of this position. */
export function comboAfter(position: Position, combo: { last: Skill | null; count: number }, skill: Skill): number {
  if (nextInCombo(position, combo.last) === skill) return combo.count + 1;
  return COMBOS[position].includes(skill) ? 1 : 0;
}

/** What a training adds when it is the `count`th link of a combo, in hundredths of a point. */
export function comboHundredths(count: number): number {
  const { percent, maxPercent } = SETTINGS.training.combo;
  return Math.min(Math.max(0, count - 1) * percent, maxPercent);
}
