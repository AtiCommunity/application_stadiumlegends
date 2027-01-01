import type { Progress, Shop } from "../../../server/src/api.ts";

const EVERYWHERE = (value: number) => ({ shooting: value, passing: value, tackling: value, reflexes: value, stamina: value });

/** A new player, at noon on the server's clock. */
export const PROGRESS: Progress = {
  now: "2027-01-04T12:00:00.000Z",
  nextDayAt: "2027-01-05T03:00:00.000Z",
  coins: 100,
  stars: 0,
  energy: 100,
  physioVisits: 0,
  skills: EVERYWHERE(10),
  talent: 50,
  popularity: { level: 1, points: 0, next: 50 },
  activity: null,
  reward: null,
  waiting: false,
  daily: null,
  trophies: [],
  match: null,
  nextMatch: { at: "2027-01-04T13:00:00.000Z", league: true, opponent: null },
  league: { level: 2, division: 1, rank: 5 },
  standing: { rank: 12, change: null, rival: { nickname: "Ada", talent: 53, gap: 3 }, guest: false },
  jobs: [
    { job: "bench-warmer", minutes: 2, energy: 5, coins: 19 },
    { job: "mole-negotiator", minutes: 5, energy: 10, coins: 42 },
    { job: "pie-taster", minutes: 10, energy: 20, coins: 85 },
  ],
  trainings: [{ skill: "shooting", price: 30 }, { skill: "reflexes", price: 30 }, { skill: "stamina", price: 30 }],
  combo: { count: 0, nextPercent: 0 },
};

/** One minute into a training of five. */
export const TRAINING: Progress = {
  ...PROGRESS,
  coins: 70,
  energy: 90,
  activity: { kind: "training", skill: "shooting", startedAt: "2027-01-04T11:59:00.000Z", endsAt: "2027-01-04T12:04:00.000Z" },
};

/** Six items of a beginner, and an empty wardrobe. */
export const SHOP: Shop = {
  items: ["bin-bag", "flippers", "paper-hat", "fan-scarf", "odd-socks", "oven-mitts"],
  legendary: { item: "wire-halo", until: "2027-01-11T03:00:00.000Z" },
  owned: [],
  food: null,
};
