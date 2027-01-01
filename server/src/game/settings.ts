/** Every balance number of the game. `test/game/balance.test.ts` plays 28 days with them. */
export const SETTINGS = {
  startingSkill: 10,
  startingCoins: 100,
  energyPerDay: 100,
  jobs: {
    /** How many jobs are offered at a time. */
    offers: 3,
    /** The player chooses how long to work, from one hour up to this many. */
    maxHours: 10,
    coinsPerHour: 25,
    /** The pay varies by this much either way. */
    spread: 0.15,
    bonusPerLevel: 0.05,
  },
  training: {
    /** How many skills are offered at a time. */
    offers: 3,
    minutes: 5,
    energy: 10,
    basePrice: 10,
    pricePerPoint: 2,
    catchUpDiscount: 0.3,
    /** What each link of a combo adds to the points, from the second on. A wrong choice or a job ends it. */
    combo: { percent: 10, maxPercent: 50 },
  },
  /** What a visit gives and costs. */
  physio: { energy: 25, stars: 1, perDay: 2 },
  gear: {
    basePrice: 150,
    /** Each level costs this many times the one before. */
    priceGrowth: 1.3,
    /** Points shared between the skills of the item. */
    bonusPerLevel: 2,
    dodgyBonus: 0.25,
    resale: 0.3,
    /** The price of a legendary item. */
    legendaryStars: 8,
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
  /** For coming back every day: coins first, a food on the fifth day, then stars. */
  daily: { coins: [25, 50, 75, 100], stars: [1, 2] },
  match: {
    moments: { min: 10, max: 14 },
    /** Different lines of commentary, for each action and for the opening, half-time and final ones. */
    lines: 12,
    breakLines: 6,
    /** How much a difference in strength weighs: 1 would follow the ratio, 0 would ignore it. */
    weight: 2,
    /** No ratio of strengths counts for more than this. */
    maxRatio: 2,
    maxGoals: 5,
    /** Chances between equals: to be blocked; then to miss or to hit the woodwork; then to beat the goalkeeper. */
    block: 0.25,
    miss: 0.2,
    woodwork: 0.1,
    goal: 0.4,
    /** How often a forward ends the attack rather than a midfielder. */
    forwards: 0.75,
    /** The least time to read a line, as a share of the match. */
    readingTime: 1 / 24,
    welcomeSeconds: 60,
    /** Leagues and friendlies. */
    clubSeconds: 300,
    /** Fictional players are worth this much more or less than the usual player. */
    fictionalSpread: 0.2,
    daysKept: 14,
  },
  grade: {
    ordinary: 6,
    win: 0.5,
    loss: -0.5,
    /** What a moment changes for the one who attacks and the one who defends. */
    actor: { goal: 1.5, save: 0.25, miss: -0.5, block: -0.25, woodwork: 0.25 },
    rival: { goal: -0.5, save: 1, miss: 0, block: 0.75, woodwork: 0 },
    /** Being much stronger or weaker than the others changes the grade by up to `maxForm`. */
    form: 1.5,
    maxForm: 1,
    /** Luck of the day, either way. */
    luck: 1,
  },
  reward: {
    coins: { win: 30, draw: 25, loss: 20 },
    winPopularity: 3,
  },
  moderation: {
    reportsPerDay: 10,
    /** Once closed. */
    keptDays: 90,
    /** What was decided from the server. */
    logDays: 365,
  },
  /** How long the server remembers people. The privacy page shows these numbers. */
  kept: {
    /** Without a visit, a guest disappears with their player. */
    guestDays: 30,
    /** Without a visit, a browser has to log in again. */
    sessionDays: 90,
    /** For the links sent by e-mail: the longest one. */
    linkHours: 24,
    /** For the counters against too many tries: the longest one. */
    limitMinutes: 60,
  },
  club: {
    places: 18,
    /** In a club run by the game, everyone plays: no more real members than places in the side. */
    gamePlaces: 11,
    /** Clubs run by the game hire newcomers up to this many, one club after another. */
    newcomers: 4,
    price: 1000,
    /** After leaving a club they had chosen. */
    waitHours: 24,
    /** Seen since then, a member is active: selected, and paid. */
    activeDays: 7,
    /** Without a visit for this long, a president is replaced. A club where nobody came for as long closes. */
    absentDays: 14,
    nameLength: 24,
    minDonation: 10,
    /** The looks of the club change ten times on the way to the last level. */
    upgrades: { maxLevel: 100, basePrice: 110, priceGrowth: 1.03, percentPerLevel: 0.5 },
    /** On the clock of Paris. */
    kickOffHours: [10, 14, 18, 22],
  },
  league: {
    clubs: 16,
    /** How many times each club meets every other one. */
    legs: 7,
    /** From a Monday at 04:00. */
    days: 28,
    /** How many clubs of each league go up, and down. Each league is above two others: twice as many go down. */
    up: 2,
    down: 4,
    points: { win: 3, draw: 1, loss: 0 },
    /** In stars, at the end of a season. `share`: of the players who arrived during it. */
    rewards: {
      arrivals: { share: 0.1, stars: 3 },
      podium: { ranks: 3, stars: 5 },
      /** For each active member of a club that goes up, or that wins the first league. */
      promoted: 3,
      champion: 5,
      /** How long they must have been in the club. */
      memberDays: 7,
    },
    /** What fictional players are worth, from the last league to the first, as a share of the median of the active players. */
    fiction: { lowest: 0.4, highest: 1.2 },
  },
  /** Popularity points needed for each level, from level 1. */
  popularity: [0, 20, 60, 110, 180, 260, 360, 480, 650, 850],
} as const;
