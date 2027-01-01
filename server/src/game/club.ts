import { SETTINGS } from "./settings.ts";

export const UPGRADES = ["stadium", "coach", "manager"] as const;
/** The stadium raises the coins of a match, the coach the training points, the manager popularity and the pay of jobs. */
export type Upgrade = (typeof UPGRADES)[number];
export type Levels = Record<Upgrade, number>;

export type Role = "president" | "captain" | "member";
export type ClubAction = "accept" | "lineUp" | "appoint" | "exclude" | "edit" | "spend";

/** The price of the level that follows this one, in coins, or null at the last one. */
export function upgradePrice(level: number): number | null {
  const { maxLevel, basePrice, priceGrowth } = SETTINGS.club.upgrades;
  return level >= maxLevel ? null : Math.round(basePrice * priceGrowth ** level);
}

/** What a level of the stadium or of the manager adds: 0.1 is 10% more. */
export const clubBonus = (level: number): number => coachHundredths(level) / 100;

/** What a level of the coach adds to every training, in hundredths of a point. */
export const coachHundredths = (level: number): number => level * SETTINGS.club.upgrades.percentPerLevel;

const CAPTAINS: readonly ClubAction[] = ["accept", "lineUp"];

export const may = (role: Role, action: ClubAction): boolean =>
  role === "president" || (role === "captain" && CAPTAINS.includes(action));
