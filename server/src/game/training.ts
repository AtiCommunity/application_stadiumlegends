import { SETTINGS } from "./settings.ts";
import { SKILLS, type Skill } from "./skills.ts";

export interface TrainingOffer {
  skill: Skill;
  /** Coins for one more point. */
  price: number;
}

/** The price of one more point. `catchUp`: the player is below the median talent. */
export function trainingPrice(skill: number, catchUp: boolean): number {
  const { basePrice, pricePerPoint, catchUpDiscount } = SETTINGS.training;
  return Math.round((basePrice + pricePerPoint * skill) * (catchUp ? 1 - catchUpDiscount : 1));
}

/** The skills that can be trained now: different ones, in their usual order. */
export function drawTrainings(random: () => number): Skill[] {
  const left: Skill[] = [...SKILLS];
  while (left.length > SETTINGS.training.offers) left.splice(Math.floor(random() * left.length), 1);
  return left;
}
