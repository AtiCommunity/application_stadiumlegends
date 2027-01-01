/** Every balance number of the game. `test/game/balance.test.ts` plays 28 days with them. */
export const SETTINGS = {
  startingSkill: 10,
  startingCoins: 100,
  energyPerDay: 100,
  jobs: {
    shifts: [{ minutes: 2, energy: 5 }, { minutes: 5, energy: 10 }, { minutes: 10, energy: 20 }],
    coinsPerEnergy: 4,
    /** The pay varies by this much either way. */
    spread: 0.15,
    bonusPerLevel: 0.05,
  },
  training: {
    minutes: 5,
    energy: 10,
    basePrice: 10,
    pricePerPoint: 2,
    catchUpDiscount: 0.3,
  },
  gear: {
    basePrice: 150,
    /** Each level costs this many times the one before. */
    priceGrowth: 1.3,
    /** Points shared between the skills of the item. */
    bonusPerLevel: 2,
    dodgyBonus: 0.25,
    resale: 0.3,
  },
  shop: {
    itemsPerDay: 6,
    /** They are drawn among this many, the best that the player may buy. */
    choice: 14,
  },
  food: {
    hours: 24,
    byLevel: { 1: { price: 60, bonus: 0.1 }, 4: { price: 120, bonus: 0.15 } },
  },
  /** Popularity points needed for each level, from level 1. */
  popularity: [0, 50, 150, 300, 500, 800, 1200, 1700, 2300, 3000],
} as const;
