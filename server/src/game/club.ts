import { SETTINGS } from "./settings.ts";

export const UPGRADES = ["stadium", "coach", "manager"] as const;
/** The stadium makes the side stronger at home, the coach trainings less tiring, the manager jobs better paid. */
export type Upgrade = (typeof UPGRADES)[number];
export type Levels = Record<Upgrade, number>;

export type Role = "president" | "captain" | "member";
export type ClubAction = "accept" | "lineUp" | "appoint" | "exclude" | "edit" | "spend" | "moderate";

/** The price of the level that follows this one, in coins, or null at the last one. */
export function upgradePrice(level: number): number | null {
  const { maxLevel, basePrice, priceGrowth } = SETTINGS.club.upgrades;
  return level >= maxLevel ? null : Math.round(basePrice * priceGrowth ** level);
}

/** What the level that follows this one costs in stars, besides its coins. */
export function upgradeStars(level: number): number {
  const { maxLevel, starsFrom } = SETTINGS.club.upgrades;
  return level < starsFrom || level >= maxLevel ? 0 : Math.floor((level - starsFrom) / 10) + 1;
}

export const CURRENCIES = ["coins", "stars"] as const;
export type Currency = (typeof CURRENCIES)[number];

/** What an upgrade changes at this level: 0.1 is 10%. */
export const clubBonus = (upgrade: Upgrade, level: number): number => Math.round(level * SETTINGS.club.upgrades.percentPerLevel[upgrade] * 10) / 1000;

const CAPTAINS: readonly ClubAction[] = ["accept", "lineUp", "moderate"];

export const may = (role: Role, action: ClubAction): boolean =>
  role === "president" || (role === "captain" && CAPTAINS.includes(action));
