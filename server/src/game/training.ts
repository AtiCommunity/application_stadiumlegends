import { SETTINGS } from "./settings.ts";

/** The price of one more point. `catchUp`: the player is below the median talent. */
export function trainingPrice(skill: number, catchUp: boolean): number {
  const { basePrice, pricePerPoint, catchUpDiscount } = SETTINGS.training;
  return Math.round((basePrice + pricePerPoint * skill) * (catchUp ? 1 - catchUpDiscount : 1));
}
