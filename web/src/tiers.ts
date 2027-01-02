/** How serious the world around a player is. It follows their popularity: a nobody trains on waste ground, a star in a centre of their own. */
export type Tier = 0 | 1 | 2 | 3;

/** The popularity level where each tier starts. The last one has no end, like popularity. */
export const TIERS_FROM = [1, 5, 10, 20] as const;

export const tierOf = (popularityLevel: number): Tier => Math.max(0, TIERS_FROM.findLastIndex((from) => popularityLevel >= from)) as Tier;

/** From this tier on, the mud of the last match is washed off before the next training. */
export const WASHED_FROM: Tier = 2;
