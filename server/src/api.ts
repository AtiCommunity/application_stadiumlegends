/** Types shared with the site, which reads this file directly: it only imports other shared files. */
import type { CrestDesign, ShirtDesign } from "./content/clubs.ts";
import type { Currency, Levels, Role, Upgrade } from "./game/club.ts";
import type { Formation } from "./game/formation.ts";
import type { Outfit } from "./game/gear.ts";
import type { JobOffer } from "./game/jobs.ts";
import type { Duels } from "./game/duels.ts";
import type { Moment } from "./game/match.ts";
import type { Skill, Skills } from "./game/skills.ts";
import type { Styles } from "./game/styles.ts";
import type { Tactic } from "./game/tactics.ts";
import type { TrainingOffer } from "./game/training.ts";
import type { Look, Position } from "./look.ts";

export type { Moment };

export interface Health {
  status: "ok" | "unavailable";
  version: string;
}

export type ReportReason = "offensive" | "real" | "pretends";

/** A name, a message of one's club or a letter, that someone finds unacceptable. */
export type NewReport = { reason: ReportReason } & ({ kind: "player"; name: string } | { kind: "club"; id: number } | { kind: "message" | "letter"; id: number });

/** Who runs this server. Null: they have not said. */
export interface LegalDetails {
  host: string | null;
  publisher: string | null;
  contact: string | null;
  /** Address of the source code. */
  source: string;
}

/** Languages of the player-facing game. */
export type Locale = "en" | "fr";

export interface Player extends Styles {
  nickname: string;
  position: Position;
  look: Look;
  /** The code of a country. Null for those who arrived before it was asked, and have not said. */
  nationality: string | null;
  /** The gear worn. */
  outfit: Outfit;
  /** Null for those who play without one. */
  club: ClubCard | null;
  /** On the shirt, from 1 to 99. Nobody else has it in the club; it changes with the club. Null without one. */
  number: number | null;
  /** What they say about themselves. Absent: nothing. */
  words?: string;
}

/** What someone chooses to start playing. */
export type NewPlayer = Omit<Player, "outfit" | "club" | "number" | "nationality" | "words" | keyof Styles> & { nationality: string };

/** What can change later. */
export type PlayerChanges = Partial<Pick<NewPlayer, "position" | "look" | "nationality"> & Styles> & {
  /** Empty to say nothing any more. */
  words?: string;
};

/** Who this browser plays as. A guest exists on this browser only. */
export interface Me {
  player: Player | null;
  account: "none" | "guest" | "permanent";
  /** Permanent accounts only. */
  email?: string;
  /** Until then, they cannot play. */
  suspendedUntil?: string;
  /** Only on a private test instance: the site offers the shortcuts. */
  testMode?: true;
}

/** Shortcuts of a private test instance. */
export type TestShortcut = "finish" | "day" | "gift" | "energy" | "tired" | "reset" | "shops" | "legendary" | "match" | "round" | "season" | "club" | "world";
/** What a private test instance gives in the amount asked. `form`: skills, with the popularity that usually comes with them. */
export type TestGain = "coins" | "stars" | "skills" | "form" | "popularity";

/** Dates are ISO texts. */
interface Times {
  startedAt: string;
  endsAt: string;
}

/** What a job or a training gave. `item`: found at work, for the locker. */
export type Gains = { kind: "job"; job: string; coins: number; popularity: number; item: string | null } | { kind: "training"; skill: Skill; points: number; coins: number; stars: number };

/** `gains`: fixed when it ends, they wait for the player to collect them. Null before. */
export type Activity = ({ kind: "job"; job: string; coins: number } | { kind: "training"; skill: Skill }) & Times & { gains: Gains | null };

/** What the player has just collected. */
export type Reward = Gains | { kind: "physio"; energy: number };

/** What a season brought to a player. */
export interface Trophy {
  season: number;
  /** Among the best of those who arrived that season, of everybody, or with a club that went up or won the first league. */
  kind: "arrivals" | "podium" | "promoted" | "champion";
  /** For the first two. */
  rank: number | null;
  /** For the last two. */
  club: ClubBadge | null;
  stars: number;
}

/** What a player did in all their finished matches, friendlies included. */
export interface CareerRecord {
  won: number;
  drawn: number;
  lost: number;
  goals: number;
  /** Goals included, without the attacks that a defender stopped. */
  shots: number;
  saves: number;
  /** The attacks they stopped as a defender. */
  blocks: number;
  /** Matches without a goal against, played as a goalkeeper or a defender. */
  cleanSheets: number;
  duelsWon: number;
  /** Shots that began with a pass, or with a dribble, that left an opponent behind. */
  passes: number;
  dribbles: number;
}

/** A player as everybody sees them. */
export interface Profile extends Player {
  talent: number;
  /** Without what the gear adds. */
  skills: Skills;
  /** Null for guests and for those who have not been seen lately. */
  rank: number | null;
  /** Of popularity. */
  level: number;
  record: CareerRecord;
  /** The latest first. */
  trophies: Omit<Trophy, "stars">[];
}

/** A player of the game, known by their club and their place in it. */
export interface Character extends Player {
  talent: number;
  /** As equal as they can be, as in a match. */
  skills: Skills;
  /** Null for the substitutes of a club run by players. */
  rank: number | null;
  /** That of their club. Null while it is in no league. */
  season: { played: number; won: number; drawn: number; lost: number; scored: number; conceded: number } | null;
}

/** One of the last matches of a player, as they played it. */
export interface PlayerMatch {
  match: number;
  at: string;
  league: boolean;
  home: boolean;
  opponent: ClubBadge;
  /** Theirs first. */
  score: [number, number];
  /** From 1 to 10 by halves. */
  grade: number;
}

/** What the wheel of the day gave: one of the prizes. */
export interface DailyReward {
  /** How many days in a row, from 1 to 7. */
  day: number;
  /** The part of the wheel where it stopped. */
  part: number;
  /** The stars that the day adds, whatever the wheel says. */
  bonus: number;
  coins?: number;
  stars?: number;
  popularity?: number;
  /** Eaten or drunk at once: the points of a dish are already in the skills. */
  food?: string;
  /** In the locker. */
  item?: string;
}

export interface Progress {
  /** The server's clock: the one of the device may be wrong. */
  now: string;
  nextDayAt: string;
  coins: number;
  stars: number;
  energy: number;
  /** When the next point comes back. Null while something is under way, or with all of them. */
  nextEnergyAt: string | null;
  /** How many today. */
  physioVisits: number;
  /** The energy of the last visit, until it is collected. */
  physioWaiting: number;
  /** Finished today: a given one brings a star. */
  trainingsToday: number;
  skills: Skills;
  talent: number;
  popularity: { level: number; points: number; next: number };
  /** Stays here once over, until it is collected. */
  activity: Activity | null;
  /** Collected by this very request. */
  reward: Reward | null;
  /** Something is waiting for the player: a visit gives it. */
  waiting: boolean;
  /** The day of the week of gifts, from 1 to 7, and whether its spin is still to come. */
  spin: { day: number; ready: boolean };
  /** Given by this very spin. */
  daily: DailyReward | null;
  /** Paid by this very visit. */
  trophies: Trophy[];
  /** Null without a club. */
  nextMatch: NextMatch | null;
  /** What waits in the club: a message that was not read, or someone who asks to come in, for those who may answer. */
  news: { chat: boolean; requests: boolean; /** How many letters were not opened. */ letters: number };
  /** Where the club is in its league. Null without one. */
  league: ClubCard["league"];
  /** In the overall ranking. Null when the account has just been deleted. */
  standing: PlayerStanding | null;
  record: CareerRecord;
  /** The latest match. Once over, its reward is credited without asking, which settles it. */
  match: { id: number; endsAt: string; settled: boolean } | null;
  jobs: JobOffer[];
  trainings: TrainingOffer[];
  /** How much less time jobs and trainings take, with the right drink: 0.15 is 15% less. */
  speed: number;
  /** The links of the combo so far, and how many percent more points the training that continues it gives. The player has to find which one. */
  combo: { count: number; nextPercent: number };
}

/** What the club of a player plays at the next kick-off. */
export interface NextMatch {
  at: string;
  /** Otherwise a friendly: every round of the season has been played. */
  league: boolean;
  /** Null when nobody knows yet: in a friendly, or in a season that has not started. */
  opponent: ClubBadge | null;
}

export interface Shop {
  /** What is offered until `renewsAt`. What was bought since leaves an empty place, null. */
  items: (string | null)[];
  renewsAt: string;
  /** Other items at once cost nothing, once a day. Then they cost a star. */
  freeRenewal: boolean;
  owned: { item: string; worn: boolean }[];
  /** What the snack bar offers until its own `renewsAt`, with its own free renewal. */
  snacks: { items: (string | null)[]; renewsAt: string; freeRenewal: boolean };
  /** Those whose effect lasts, one of a kind at most. */
  drinks: { id: string; until: string }[];
  /** The points bought so far in each skill: they make the next ones dearer. */
  eaten: Partial<Skills>;
}

/** Shopping and changing clothes also move coins and talent. */
export interface ShopAnswer {
  shop: Shop;
  progress: Progress;
}

export interface MatchSide {
  club: ClubBadge;
  /** In the order that `actor`, `rival` and `place` refer to. */
  players: MatchPlayer[];
}

export interface MatchPlayer {
  name: string;
  /** On the shirt. */
  number: number;
  position: Position;
  /** What a real player looks like today. */
  drawn?: Pick<Player, "look">;
}

/** A match as far as it has been played: what comes next is never here, not even how much is left. */
export interface Match {
  id: number;
  now: string;
  kickOff: string;
  endsAt: string;
  home: MatchSide;
  away: MatchSide;
  /** Where it counts. `round` starts at 1. Null for a friendly. */
  league: { level: number; division: number; round: number } | null;
  /** Where the reader plays, if they do. */
  you: { side: "home" | "away"; place: number } | null;
  score: [number, number];
  /** Which line is told at kick-off, then at half-time. */
  opening: number;
  halfTime: number | null;
  moments: Moment[];
  /** When to ask again. Null once the match is over. */
  nextAt: string | null;
  /** Who attacks next, how and when, for the scene to bring them the ball in time. How it ends stays a secret until then. */
  next: Pick<Moment, "side" | "actor" | "kind" | "foul"> & { at: string } | null;
  end: MatchEnd | null;
}

export interface MatchEnd {
  line: number;
  /** From 1 to 10 by halves, home side first. */
  grades: [number[], number[]];
  /** In percent. Null, as the duels, for the matches played before they were counted. */
  possession: [number, number] | null;
  /** Won and lost by each player. */
  duels: [Duels[], Duels[]] | null;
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
  /** Only where players are drawn. Without one, they wear the colours of the crest. */
  shirt?: ShirtDesign | null;
}

export interface ClubCard extends ClubBadge {
  id: number;
  members: number;
  /** Closed clubs are joined on request. */
  open: boolean;
  /** Null for a moment when the club is just arriving. */
  league: { level: number; division: number; rank: number } | null;
}

/** A table, the leader first. */
export interface League {
  level: number;
  division: number;
  /** How many levels there are: the last one is the lowest. */
  levels: number;
  /** How many rounds of the season have kicked off, then how many there are. */
  round: number;
  rounds: number;
  endsAt: string;
  places: {
    /** Null for a moment when the club has just closed. */
    club: ClubCard | null;
    rank: number;
    points: number;
    played: number;
    won: number;
    drawn: number;
    lost: number;
    scored: number;
    conceded: number;
    /** Where the club goes if the season ends now. */
    zone: "up" | "down" | null;
  }[];
}

/** A page of all the clubs, from the rank `from`. `yours`: the rank of the reader's club. */
export interface ClubRanking {
  from: number;
  total: number;
  /** The rank of the club that was asked for. Null: it is not in this ranking. */
  found?: number | null;
  yours: number | null;
  clubs: (ClubCard & { rank: number; points: number })[];
}

export interface PlayerStanding {
  /** For a guest, who is not in the ranking: the rank they would have. */
  rank: number;
  /** How many ranks were gained since the start of the day. Null for those who were not ranked then. */
  change: number | null;
  /** The player just above. Null for the first. `gap`: 0 when only popularity makes the difference. */
  rival: { nickname: string; talent: number; gap: number } | null;
  guest: boolean;
}

/** A page of the players, from the rank `from`. */
export interface PlayerRanking {
  from: number;
  total: number;
  /** The rank of the name that was searched. Null: nobody here has one like it. */
  found?: number | null;
  you: PlayerStanding | null;
<<<<<<< HEAD
  /** `fictional`: a player of the game, who wins nothing. */
  players: { rank: number; nickname: string; position: Position; talent: number; /** Null for those who play without one. */ club: ClubBadge | null; fictional: boolean; you: boolean }[];
=======
  /** `fictional`: a player of the game, who wins nothing. `seat`: where their profile is, null for the others. */
  players: { rank: number; nickname: string; position: Position; talent: number; club: ClubBadge; fictional: boolean; seat: { club: number; place: number } | null; you: boolean }[];
>>>>>>> origin/main
  /** Only for the ranking of a nationality: which one, null when the reader has none, and those that have someone in the ranking. */
  nation?: { country: string | null; countries: { code: string; players: number }[] };
}

/** `clubs` are run by players: those that were searched, otherwise open ones with room. */
export interface ClubList {
  clubs: ClubCard[];
  gameRun: ClubCard[];
}

export interface Club extends ClubCard {
  /** What it says about itself. Absent: nothing. */
  words?: string;
  /** The place of the reader, if they belong to it. `hired`: the game put them there, and they may join another at once. */
  you: { role: Role; hired: boolean } | null;
  /** The reader asked to join. */
  asked: boolean;
  /** When the reader may choose a club again. Null: now. */
  waitUntil: string | null;
  /** The president, then the captains, then the oldest members. */
  people: { id: number; number: number; nickname: string; position: Position; talent: number; role: Role; active: boolean }[];
  /** Who fills the places of the side that no active member holds. `place`: in the order of the formation. */
  substitutes: { place: number; number: number; name: string; position: Position; talent: number }[];
  levels: Levels;
  formation: Formation;
  /** Who would play now, in the order of the formation. Null for a substitute. */
  eleven: (number | null)[];
  /** For visitors: its table, and its last league matches, the latest first. `score`: theirs, then the one of the opponent. */
  season: {
    played: number;
    won: number;
    drawn: number;
    lost: number;
    scored: number;
    conceded: number;
    points: number;
    results: { match: number; at: string; home: boolean; opponent: ClubBadge; score: [number, number] }[];
  } | null;
  /** For members only. */
  inside: {
    coins: number;
    stars: number;
    /** Of the next level in coins, or null at the last one. See `upgradeStars` for its stars. */
    prices: Record<Upgrade, number | null>;
    /** The latest first. Without a nickname: the game, or a deleted account. */
    movements: { nickname: string | null; currency: Currency; amount: number; reason: "donation" | Upgrade; at: string }[];
    tactic: Tactic;
    /** What the coach knows about the eleven. `wished`: a captain chose them. */
    lineup: { id: number | null; wished: boolean; strength: number }[];
    /** For those who may answer them. */
    requests: { id: number; nickname: string; position: Position; talent: number }[] | null;
    /** Who may change the shirt, besides the president. */
    tailors: number[];
  } | null;
}

/** A friendly that has just kicked off. */
export interface AskedMatch {
  match: number;
}

/** What the members of a club wrote, the latest last. */
/** The letter box of a player, the latest first. */
export interface Letters {
  letters: { id: number; at: string; from: string; subject: string; text: string; read: boolean }[];
  /** Whose letters no longer arrive. */
  blocked: string[];
}

export interface Chat {
  messages: {
    id: number;
    at: string;
    nickname: string;
    text: string;
    yours: boolean;
    /** One's own, or anyone's for the president and the captains. */
    removable: boolean;
  }[];
}
