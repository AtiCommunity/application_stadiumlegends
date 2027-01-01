/** Types shared with the site, which reads this file directly: it only imports other shared files. */
import type { CrestDesign } from "./content/clubs.ts";
import type { Levels, Role, Upgrade } from "./game/club.ts";
import type { Outfit } from "./game/gear.ts";
import type { JobOffer } from "./game/jobs.ts";
import type { Moment } from "./game/match.ts";
import type { Skill, Skills } from "./game/skills.ts";
import type { Look, Position } from "./look.ts";

export type { Moment };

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
  club: ClubCard;
}

/** What someone chooses to start playing. */
export type NewPlayer = Omit<Player, "outfit" | "club">;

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
export type TestShortcut = "finish" | "day" | "coins" | "popularity" | "match";

/** Dates are ISO texts. */
interface Times {
  startedAt: string;
  endsAt: string;
}

export type Activity = ({ kind: "job"; job: string; coins: number } | { kind: "training"; skill: Skill }) & Times;

/** What a finished activity gave. A training gives one point, sometimes two thanks to the coach of the club. */
export type Reward = { kind: "job"; job: string; coins: number } | { kind: "training"; skill: Skill; points: number };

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
  /** When every club plays next. */
  nextKickOff: string;
  /** The latest match. Once over, collecting credits its reward, which settles it. */
  match: { id: number; endsAt: string; settled: boolean } | null;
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

export interface MatchSide {
  club: ClubBadge;
  /** In the order that `actor`, `rival` and `place` refer to. */
  players: { name: string; position: Position }[];
}

/** A match as far as it has been played: what comes next is never here, not even how much is left. */
export interface Match {
  id: number;
  now: string;
  kickOff: string;
  endsAt: string;
  home: MatchSide;
  away: MatchSide;
  /** Where the reader plays, if they do. */
  you: { side: "home" | "away"; place: number } | null;
  score: [number, number];
  /** Which line is told at kick-off, then at half-time. */
  opening: number;
  halfTime: number | null;
  moments: Moment[];
  /** When to ask again. Null once the match is over. */
  nextAt: string | null;
  end: MatchEnd | null;
}

export interface MatchEnd {
  line: number;
  /** From 1 to 10 by halves, home side first. */
  grades: [number[], number[]];
  /** What the match brings to the reader, if they played. */
  reward: { coins: number; popularity: number } | null;
}

/** What identifies a club on sight. */
export interface ClubBadge {
  /** For clubs run by the game: the site has their name in each language. */
  game: string | null;
  /** From 2 on, a reserve side of the same club. */
  side: number;
  /** For clubs run by players. */
  name: string | null;
  /** Null when the club left the game since. */
  crest: CrestDesign | null;
}

export interface ClubCard extends ClubBadge {
  id: number;
  members: number;
  /** Closed clubs are joined on request. */
  open: boolean;
  /** Null for a moment when the club is just arriving. */
  league: { level: number; division: number; rank: number } | null;
}

/** `clubs` are run by players: those that were searched, otherwise open ones with room. */
export interface ClubList {
  clubs: ClubCard[];
  gameRun: ClubCard[];
}

export interface Club extends ClubCard {
  /** The place of the reader, if they belong to it. `hired`: the game put them there, and they may join another at once. */
  you: { role: Role; hired: boolean } | null;
  /** The reader asked to join. */
  asked: boolean;
  /** When the reader may choose a club again. Null: now. */
  waitUntil: string | null;
  /** The president, then the captains, then the oldest members. */
  people: { id: number; nickname: string; position: Position; talent: number; role: Role; active: boolean }[];
  /** For members only. */
  inside: {
    coins: number;
    levels: Levels;
    /** Of the next level, or null at the last one. */
    prices: Record<Upgrade, number | null>;
    /** The latest first. Without a nickname: the game, or a deleted account. */
    movements: { nickname: string | null; amount: number; reason: "donation" | Upgrade; at: string }[];
    /** Who would play now, in the order of the formation. `id` is null for a substitute; `wished`: a captain chose them. */
    lineup: { id: number | null; wished: boolean; strength: number }[];
    /** For those who may answer them. */
    requests: { id: number; nickname: string; position: Position; talent: number }[] | null;
  } | null;
}
