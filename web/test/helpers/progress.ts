import type { CareerRecord, Progress, Shop } from "../../../server/src/api.ts";
import { STARTING_SKILLS } from "../../../server/src/game/skills.ts";

export const RECORD: CareerRecord = { won: 5, drawn: 3, lost: 4, goals: 2, shots: 9, saves: 31, blocks: 17, cleanSheets: 6, duelsWon: 24, passes: 7, dribbles: 8 };

/** A new player, at noon on the server's clock. */
export const PROGRESS: Progress = {
  now: "2027-01-04T12:00:00.000Z",
  nextDayAt: "2027-01-05T03:00:00.000Z",
  coins: 100,
  stars: 0,
  energy: 100,
  nextEnergyAt: null,
  physioVisits: 0,
  physioWaiting: 0,
  trainingsToday: 0,
  skills: STARTING_SKILLS,
  talent: 50,
  popularity: { level: 1, points: 0, next: 50 },
  activity: null,
  reward: null,
  waiting: false,
  spin: { day: 1, ready: false },
  daily: null,
  trophies: [],
  match: null,
  nextMatch: { at: "2027-01-04T13:00:00.000Z", league: true, opponent: null },
  news: { chat: false, requests: false, letters: 0 },
  league: { level: 2, division: 1, rank: 5 },
  standing: { rank: 12, change: null, rival: { nickname: "Ada", talent: 53, gap: 3 }, guest: false },
  record: RECORD,
  jobs: [
    { job: "mole-negotiator", coinsPerHour: 25 },
  ],
  trainings: [
    { skill: "shooting", minutes: 10, energy: 10, coins: 6, level: 10, points: 5, stars: 0 },
    { skill: "sprint", minutes: 5, energy: 5, coins: 2, level: 10, points: 2, stars: 0 },
    { skill: "stamina", minutes: 20, energy: 40, coins: 8, level: 10, points: 10, stars: 0 },
  ],
  combo: { count: 0, nextPercent: 0 },
  speed: 0,
};

/** One minute into a training of five. */
export const TRAINING: Progress = {
  ...PROGRESS,
  energy: 90,
  activity: { kind: "training", skill: "shooting", startedAt: "2027-01-04T11:59:00.000Z", endsAt: "2027-01-04T12:04:00.000Z", gains: null },
};

/** Eight items of a beginner, and an empty wardrobe. */
export const SHOP: Shop = {
  items: ["bin-bag", "flippers", "paper-hat", "fan-scarf", "odd-socks", "oven-mitts", "pyjama-top", "holey-socks"],
  renewsAt: "2027-01-04T20:00:00.000Z",
  freeRenewal: false,
  owned: [],
  snacks: {
    items: ["cold-chips", "shared-crisps", "stale-bread", "popping-candy", "triple-coffee", "shaken-soda", "boss-lemonade", "turbo-syrup"],
    renewsAt: "2027-01-04T20:00:00.000Z",
    freeRenewal: false,
  },
  drinks: [],
  eaten: {},
};
