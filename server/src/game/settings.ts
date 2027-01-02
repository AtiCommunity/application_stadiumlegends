/** Every balance number of the game. `test/game/balance.test.ts` plays 28 days with them. */
export const SETTINGS = {
  startingSkill: 10,
  startingCoins: 100,
  /** The most a player can have, and what a whole day of rest gives back. */
  energyPerDay: 100,
  jobs: {
    /** One job at a time. Another one comes once it is started. */
    offers: 1,
    /** The player chooses how long to work, from one hour up to this many. */
    maxHours: 10,
    coinsPerHour: 54,
    popularityPerHour: 1,
    /** The chance, for each hour worked, to come home with something to wear. */
    clothesPerHour: 0.02,
    /** The pay varies by this much either way. */
    spread: 0.15,
    /** Each popularity level pays this many times the one before, up to `steady`. Each one above adds as much as that last one did: coins do not run away. */
    payGrowth: 1.12,
    steady: 10,
  },
  training: {
    /** How many skills are offered at a time. */
    offers: 3,
    /** How long an offer can last, and what it pays to a beginner, who can buy a garment after three trainings or three hours of work: ten minutes pay the most for the energy they take. */
    sessions: [{ minutes: 5, coins: 15 }, { minutes: 10, coins: 40 }, { minutes: 15, coins: 50 }, { minutes: 20, coins: 60 }],
    /** How much of the growth of job pay it gets with popularity. A day of energy pays less than a night of work, and ever less in comparison: jobs must stay the way to earn. */
    payShare: 0.5,
    energyPerMinute: 1,
    /** Stamina tires twice as much. */
    staminaEnergy: 2,
    /** Each energy above ten makes the whole training worth this much more, each one below this much less: a long effort pays. */
    effort: 0.02,
    /** The points that ten energy give, as long as the skill is below `below`. From 30 on, always as many: no skill is ever finished, and late players still close the gap. */
    gains: [{ below: 15, points: 5 }, { below: 19, points: 4 }, { below: 25, points: 3 }, { below: 30, points: 2.5 }, { below: Infinity, points: 2 }],
    /** What each link of a combo adds to the points, from the second on. A wrong choice or a job ends it. */
    combo: { percent: 10, maxPercent: 50 },
    /** Once a day, the training that makes this many brings this. */
    star: { trainings: 3, stars: 1 },
    /** How often one of the offers brings a star. It waits until a training is finished, so that cancelling draws no other. A star spent at the physio gives the energy of five trainings at most: far from enough to win it back. */
    starChance: 0.1,
  },
  /** What a visit gives and costs. */
  physio: { energy: 25, stars: 1, perDay: 10 },
  gear: {
    basePrice: 150,
    /** Each level costs this many times the one before. */
    priceGrowth: 1.3,
    /** Points shared between the skills that the item improves. */
    bonusPerLevel: 2,
    /** Above this level, the points of an item grow like the square of its level. */
    growsFrom: 10,
    /** Each time the player climbs this many popularity levels, the items come back better by as many levels. */
    renewedEvery: 10,
    dodgyBonus: 0.25,
    resale: 0.3,
    /** What a legendary item adds to the talent, above the best of its slot for its owner's level. */
    legendaryBonus: 0.25,
    /** The price of a legendary item. */
    legendaryStars: 8,
    /** How often a selection of the shop has one among its items. */
    legendaryChance: 0.15,
  },
  shop: {
    items: 8,
    /** New ones come this often, or at once: free once a day, then for a star. */
    hours: 10,
    renewalStars: 1,
    /** They are drawn among this many, the best that the player may buy. */
    choice: 14,
  },
  food: {
    /** Renewed like the shop. */
    items: 8,
    /** Each point bought in a skill makes the next one this many times dearer. Above level 10, the points grow like the square of the level. */
    dishes: { price: 60, priceGrowth: 1.15, points: { 1: 1, 4: 2 }, pointsPerSquare: 1 / 40 },
    /** What they add: to a skill during matches, to the pay of jobs, and off the time of jobs and trainings. */
    drinks: {
      days: 7,
      byLevel: { 1: { price: 100, match: 0.1, pay: 0.3, speed: 0.15 }, 4: { price: 200, match: 0.15, pay: 0.5, speed: 0.3 } },
    },
  },
  /** For coming back every day: a spin of the wheel, and stars on the last days of the week. */
  daily: {
    stars: [1, 2],
    /** The parts of the wheel, clockwise, with their chances out of 100. */
    wheel: [
      { prize: "coins", chance: 14 }, { prize: "dish", chance: 8 }, { prize: "star", chance: 9 }, { prize: "purse", chance: 8 },
      { prize: "drink", chance: 12 }, { prize: "item", chance: 5 }, { prize: "coins", chance: 14 }, { prize: "dish", chance: 8 },
      { prize: "popularity", chance: 12 }, { prize: "purse", chance: 8 }, { prize: "legendary", chance: 2 },
    ],
    /** What coins are worth: as many hours of an ordinary job. */
    hours: { coins: 2, purse: 5 },
    popularity: 10,
  },
  match: {
    moments: { min: 10, max: 14 },
    /** Different lines of commentary, for each action and for the opening, half-time and final ones. */
    lines: 12,
    breakLines: 6,
    /** How much a difference in strength weighs: 1 would follow the ratio, 0 would ignore it. */
    weight: 2,
    /** No ratio of strengths counts for more than this. Twice as strong already wins 99 times out of 100: this only keeps the numbers sound. */
    maxRatio: 5,
    maxGoals: 5,
    /** Duels between the chances, in both sides together. */
    duels: { min: 40, max: 60 },
    /** Chances between equals: to be blocked; then to miss or to hit the woodwork; then to beat the goalkeeper. */
    block: 0.22,
    woodwork: 0.1,
    /** What each skill does. The shares of a mix add up to 1: they make the weight of a skill in the talent, in `skills.ts`, close to what it brings in a match. */
    skills: {
      /** To go past an opponent, and to stop that. */
      ways: {
        dribble: { attack: { dribbling: 1 }, defend: { tackling: 1 } },
        run: { attack: { sprint: 1 }, defend: { tackling: 0.9, interceptions: 0.1 } },
        pass: { attack: { passing: 1 }, defend: { tackling: 0.4, interceptions: 0.6 } },
      },
      /** To score, and to save. `often`: how many of the shots of each line leave that way. Then the chances between equals. */
      kinds: {
        close: { attack: { shooting: 1 }, defend: { reflexes: 0.7, close_shots: 0.3 }, miss: 0.15, goal: 0.42 },
        long: { attack: { shooting: 1 }, defend: { reflexes: 0.6, long_shots: 0.4 }, miss: 0.32, goal: 0.34 },
        header: { attack: { heading: 1 }, defend: { reflexes: 0.7, close_shots: 0.3 }, miss: 0.2, goal: 0.4 },
        clearance: { attack: { clearances: 1 }, defend: { reflexes: 0.5, long_shots: 0.5 }, miss: 0.5, goal: 0.3 },
        /** Nobody saves it. */
        empty: { attack: { shooting: 1 }, defend: {}, miss: 0.35, goal: 1 },
      },
      /** To have the ball, and so to attack. */
      control: [
        { position: "midfielder", weight: 0.8, mix: { passing: 0.75, interceptions: 0.25 } },
        { position: "defender", weight: 0.1, mix: { passing: 0.75, dribbling: 0.25 } },
        { position: "goalkeeper", weight: 0.1, mix: { clearances: 1 } },
      ],
      /** How much stamina counts at the last minute, in any action. Half of it over a whole match. */
      tired: 0.4,
    },
    /** How often each line ends the attacks, the kinds of its shots, and how many opponents of each line it meets on its way: the further from the goal, the more there are. */
    attacks: {
      forward: { often: 0.66, kinds: { close: 0.6, long: 0.15, header: 0.25, clearance: 0 }, meets: { forward: 0, midfielder: 0, defender: 1 } },
      midfielder: { often: 0.22, kinds: { close: 0.45, long: 0.45, header: 0.1, clearance: 0 }, meets: { forward: 0, midfielder: 0.5, defender: 1 } },
      defender: { often: 0.08, kinds: { close: 0.1, long: 0.4, header: 0.5, clearance: 0 }, meets: { forward: 0.5, midfielder: 0.5, defender: 1 } },
      /** All the way, or from home. */
      goalkeeper: { often: 0.04, kinds: { close: 0.3, long: 0.2, header: 0, clearance: 0.5 }, meets: { forward: 1, midfielder: 1, defender: 1 } },
    },
    /** How often whoever stops a goalkeeper far from home gets the next chance, in front of an empty goal. */
    emptyGoal: 0.6,
    /** Lines of commentary for what is not an ordinary attack. "keeper": a goalkeeper who went up the pitch. */
    special: {
      long: { goal: 5, save: 5, miss: 5, block: 0, woodwork: 5 },
      header: { goal: 5, save: 5, miss: 5, block: 0, woodwork: 5 },
      clearance: { goal: 4, save: 4, miss: 4, block: 0, woodwork: 4 },
      empty: { goal: 4, save: 0, miss: 4, block: 0, woodwork: 2 },
      keeper: { goal: 3, save: 3, miss: 3, block: 3, woodwork: 3 },
    },
    /** How often a midfielder or a forward who came back stands there rather than a defender. */
    helps: { midfielder: 0.15, forward: 0.05 },
    /** What each player more than usual in a line adds to its strength, and each one less takes away. Every formation is as good as another between equals. */
    numbers: { defender: 0.05, midfielder: 0.04, forward: 0.05 },
    /** What each tactic adds to the strength of a line or takes away, and the level of the coach that teaches it. Only the last one is better than balanced between equals. */
    tactics: {
      balanced: { coach: 0, defender: 0, midfielder: 0, forward: 0 },
      defensive: { coach: 5, defender: 0.1, midfielder: 0, forward: -0.1 },
      attacking: { coach: 10, defender: -0.1, midfielder: 0, forward: 0.1 },
      possession: { coach: 20, defender: -0.05, midfielder: 0.1, forward: -0.05 },
      counter: { coach: 30, defender: 0.05, midfielder: -0.1, forward: 0.05 },
      total: { coach: 50, defender: 0.02, midfielder: 0.02, forward: 0.02 },
    },
    /** What the way a player attacks and the way a defender tackles add to the chances above. Every style scores and concedes as much as another between equals. */
    passing: {
      short: { block: 0.05, miss: -0.05 },
      mixed: { block: 0, miss: 0 },
      long: { block: -0.05, miss: 0.04 },
    },
    tackling: {
      soft: { block: -0.05, goal: -0.025 },
      normal: { block: 0, goal: 0 },
      hard: { block: 0.05, goal: 0.03 },
    },
    /** How often a chance is a free kick, by the way the defender tackles. Some lines of commentary rule it out. */
    fouls: { soft: 0.15, normal: 0.3, hard: 0.5 },
    /** The least time between two lines, as a share of the match: enough to read one, and to see how the ball gets from that moment to the next. */
    readingTime: 1 / 17,
    welcomeSeconds: 90,
    /** Leagues and friendlies. */
    clubSeconds: 300,
    /** What a friendly against a chosen club costs to the member who asks for it. One a day for each club. */
    friendlyStars: 1,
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
  /** What players write to each other. `inbox`: how many letters a box holds. `perDay`: how many a player sends. */
  letters: { subjectLength: 40, length: 500, inbox: 100, perDay: 30, daysKept: 30 },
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
    /** What substitutes are worth, as a share of the talent of the best active member. */
    substitutes: 0.5,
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
    /** Above `starsFrom`, half-way as in the original, each level also costs a star, and one more every ten levels. */
    upgrades: { maxLevel: 100, starsFrom: 50, basePrice: 110, priceGrowth: 1.03, percentPerLevel: { stadium: 0.5, coach: 0.5, manager: 1 } },
    /** On the clock of Paris. */
    kickOffHours: [10, 14, 18, 22],
    /** `shown`: how many of the latest messages the members see. */
    chat: { length: 200, shown: 50, perMinute: 10, daysKept: 30 },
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
  /** Popularity points needed for each of the first levels. From there without end, each level takes `step` more points than the one before. */
  popularity: { first: [0, 20, 60, 120, 210, 320, 460, 630, 850, 1100], step: 30 },
} as const;
