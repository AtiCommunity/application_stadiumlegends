/** Types shared with the site, which reads this file directly: it only imports other shared files. */
import type { Outfit } from "./game/gear.ts";
import type { JobOffer } from "./game/jobs.ts";
import type { Skill, Skills } from "./game/skills.ts";
import type { Look, Position } from "./look.ts";

export type { Moment } from "./game/match.ts";

export interface Health {
  status: "ok" | "unavailable";
  version: string;
}

/** Languages of the player-facing game. */
export type Locale = "en" | "fr";

export interface Player {
  nickname: string;
  position: Position;
  look: Look;
  /** The gear worn. */
  outfit: Outfit;
}

/** What someone chooses to start playing. */
export type NewPlayer = Omit<Player, "outfit">;

/** Who this browser plays as. A guest exists on this browser only. */
export interface Me {
  player: Player | null;
  account: "none" | "guest" | "permanent";
  /** Permanent accounts only. */
  email?: string;
  /** Only on a private test instance: the site offers the shortcuts. */
  testMode?: true;
}

/** Shortcuts of a private test instance. */
export type TestShortcut = "finish" | "day" | "coins" | "popularity";

/** Dates are ISO texts. */
interface Times {
  startedAt: string;
  endsAt: string;
}

export type Activity = ({ kind: "job"; job: string; coins: number } | { kind: "training"; skill: Skill }) & Times;

/** What a finished activity gave. A training always gives one point. */
export type Reward = { kind: "job"; job: string; coins: number } | { kind: "training"; skill: Skill };

export interface Progress {
  /** The server's clock: the one of the device may be wrong. */
  now: string;
  nextDayAt: string;
  coins: number;
  stars: number;
  energy: number;
  skills: Skills;
  talent: number;
  popularity: { level: number; points: number; next: number | null };
  /** Stays here once over, until it is collected. */
  activity: Activity | null;
  /** Collected by this very request. */
  reward: Reward | null;
  jobs: JobOffer[];
  /** Coins for one more point in each skill. */
  prices: Skills;
}

export interface Shop {
  /** The items of the day, including those bought since. */
  items: string[];
  owned: { item: string; worn: boolean }[];
  /** The food whose effect lasts. */
  food: { id: string; until: string } | null;
}

/** Shopping and changing clothes also move coins and talent. */
export interface ShopAnswer {
  shop: Shop;
  progress: Progress;
}
