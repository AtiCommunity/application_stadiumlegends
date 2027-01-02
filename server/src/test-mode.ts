/** The test mode: shortcuts to try the whole game quickly, only for a private test instance. */
import type pg from "pg";
import type { TestGain } from "./api.ts";
import { ConfigError } from "./config.ts";
import { ITEMS } from "./content/items.ts";
import { transaction } from "./db/pool.ts";
import { STREAK } from "./game/daily.ts";
import { dayAfter, gameDay } from "./game/day.ts";
import { popularityLevel, popularityNeeded } from "./game/popularity.ts";
import { SETTINGS } from "./game/settings.ts";
import { SKILLS_OF, STARTING_SKILLS, talent, talentPoints } from "./game/skills.ts";
import { openOffice } from "./leagues/places.ts";
import { endSeason } from "./leagues/seasons.ts";
import { playNow } from "./matches/friendlies.ts";
import type { Mailer } from "./mail/mailer.ts";
import { renewRanking } from "./rankings/daily.ts";
import { playAll } from "./matches/kickoff.ts";
import { changeStateIn, move, type PlayerState } from "./progress/player.ts";
import { Refusal } from "./progress/refusal.ts";
import { restock, restockSnacks } from "./progress/shop.ts";

const MARK = "test_mode";
/** Someone who plays every day has about this much talent, times the square of their popularity level. */
const TALENT_PER_LEVEL = 9;
const CLUB_LEVELS = 10;

/** Players who used shortcuts must never meet the others: a database belongs to one mode for ever. */
export async function checkTestMode(pool: pg.Pool, testMode: boolean): Promise<void> {
  const marked = (await pool.query("SELECT 1 FROM settings WHERE key = $1", [MARK])).rows.length > 0;
  if (marked === testMode) return;
  if (marked) throw new ConfigError("this database comes from the test mode: set TEST_MODE=1, or start from an empty database");
  if ((await pool.query("SELECT 1 FROM players LIMIT 1")).rows.length > 0) {
    throw new ConfigError("TEST_MODE=1, but this database already has real players: start from an empty database");
  }
  await pool.query("INSERT INTO settings (key, value) VALUES ($1, '1') ON CONFLICT (key) DO NOTHING", [MARK]);
}

export interface Mailbox extends Mailer {
  /** The link of the latest e-mail, from the root of the site. Null before the first one. */
  latestLink(): string | null;
}

/** Keeps the latest e-mail instead of sending it: a test instance has no mail server. */
export function createMailbox(): Mailbox {
  let latest: string | null = null;
  return {
    send: async ({ text }) => {
      const link = URL.parse(/https?:\/\/\S+/.exec(text)?.[0] ?? "");
      latest = link && link.pathname + link.hash;
    },
    latestLink: () => latest,
  };
}

/** The columns are whole numbers up to 2^31, and the talent adds up a hundred times each skill. */
const MOST = { coins: 2_000_000_000, stars: 2_000_000_000, skills: 10_000_000, popularity: 10_000 };
/** The most that one gain can ask for. */
export const MOST_AT_ONCE = MOST.skills;

async function earn(client: pg.PoolClient, state: PlayerState, currency: "coins" | "stars", amount: number, now: Date): Promise<void> {
  await setPurse(client, state, currency, Math.min(state[currency] + amount, MOST[currency]), now);
}

/** In the five skills of the position. */
function strengthen(state: PlayerState, amount: number): void {
  for (const skill of SKILLS_OF[state.position]) state.skills[skill] = Math.min(state.skills[skill] + amount, MOST.skills);
}

type Gain = (client: pg.PoolClient, state: PlayerState, amount: number, now: Date) => Promise<void>;

export const GAINS = {
  coins: (client, state, amount, now) => earn(client, state, "coins", amount, now),
  stars: (client, state, amount, now) => earn(client, state, "stars", amount, now),
  skills: async (_client, state, amount) => strengthen(state, amount),
  /** With at least the popularity that usually comes with the skills: otherwise the shops have nothing to match. */
  form: async (_client, state, amount) => {
    strengthen(state, amount);
    const usual = Math.floor(Math.sqrt(talent(talentPoints(state.skills, state.position)) / TALENT_PER_LEVEL));
    state.popularity = Math.max(state.popularity, popularityNeeded(Math.max(1, usual)));
  },
  /** In levels. */
  popularity: async (_client, state, amount) => {
    state.popularity = popularityNeeded(Math.min(popularityLevel(state.popularity) + amount, MOST.popularity));
  },
} satisfies Record<TestGain, Gain>;

type Shortcut = (client: pg.PoolClient, state: PlayerState, now: Date) => Promise<void>;

async function setPurse(client: pg.PoolClient, state: PlayerState, currency: "coins" | "stars", total: number, now: Date): Promise<void> {
  const amount = total - state[currency];
  if (amount !== 0) await move(client, state, { currency, amount, reason: "test" }, now);
}

async function renewShops(client: pg.PoolClient, state: PlayerState, now: Date): Promise<void> {
  await client.query("UPDATE players SET free_renewals = '{}' WHERE account_id = $1", [state.accountId]);
  restock(state, now);
  restockSnacks(state, now);
}

/** What starting again empties and sets back. The test of this shortcut fails when something new is stored and forgotten here. */
const MADE_BY_PLAYER = ["activities", "owned_items", "ledger", "match_players", "trophies", "daily_ranks", "club_requests"];
const CAREER = ["won", "drawn", "lost", "goals", "shots", "saves", "blocks", "clean_sheets", "duels_won", "passes", "dribbles", "founded_club", "passing_style", "tackling_style", "words"];

const CLUB = "coins = DEFAULT, stars = DEFAULT, stadium = DEFAULT, coach = DEFAULT, manager = DEFAULT, tactic = DEFAULT, friendly_day = DEFAULT";

export const SHORTCUTS = {
  /** Its gains are then collected as usual. */
  finish: async (client, state, now) => {
    await client.query("UPDATE activities SET ends_at = $2 WHERE account_id = $1 AND ends_at > $2", [state.accountId, now]);
  },
  /** What a new day brings, without moving the clock. */
  day: async (client, state, now) => {
    await renewRanking(client, now);
    await client.query("UPDATE club_members SET left_at = NULL WHERE account_id = $1", [state.accountId]);
    state.energy = SETTINGS.energyPerDay;
    state.physioVisits = 0;
    state.trainingsToday = 0;
    state.visit.day = dayAfter(gameDay(now), -1);
    state.drinks = {};
    await renewShops(client, state, now);
  },
  /** The next spin counts as the last day of a whole week. */
  gift: async (_client, state, now) => {
    state.visit = { day: dayAfter(gameDay(now), -1), streak: STREAK - 1 };
  },
  energy: async (_client, state) => {
    state.energy = SETTINGS.energyPerDay;
    state.physioVisits = 0;
  },
  tired: async (_client, state) => {
    state.energy = 0;
  },
  shops: renewShops,
  /** One that the player does not own yet. */
  legendary: async (client, state, now) => {
    const item = Object.keys(ITEMS).find((id) => ITEMS[id]!.rarity === "legendary" && !state.owned.some((own) => own.item === id));
    if (item) await client.query("INSERT INTO owned_items (account_id, item, bought_at) VALUES ($1, $2, $3)", [state.accountId, item, now]);
  },
  /**
   * The player as on the first day, and their club without money nor upgrades. They keep who they are, their club and
   * what they wrote to others. The other members lose nothing of their own.
   */
  reset: async (client, state, now) => {
    for (const table of MADE_BY_PLAYER) await client.query(`DELETE FROM ${table} WHERE account_id = $1`, [state.accountId]);
    await client.query(
      `UPDATE players SET ${CAREER.map((column) => `${column} = DEFAULT`).join(", ")} WHERE account_id = $1`, [state.accountId]);
    const { rows: [member] } = await client.query<{ club_id: number | null }>(
      "UPDATE club_members SET left_at = NULL WHERE account_id = $1 RETURNING club_id", [state.accountId]);
    await client.query(
      `UPDATE clubs SET ${CLUB} WHERE id = $1`, [member!.club_id]);
    await client.query("DELETE FROM club_ledger WHERE club_id = $1", [member!.club_id]);
    Object.assign(state, {
      skills: { ...STARTING_SKILLS }, skillParts: {}, eaten: {}, drinks: {}, owned: [], popularity: 0, coins: 0, stars: 0,
      energy: SETTINGS.energyPerDay, physioVisits: 0, physioWaiting: 0, trainingsToday: 0, trainingLast: null, trainingCombo: 0, trainingDraw: 0, jobDraw: 0,
      visit: { day: "", streak: 0 }, activity: null, match: null,
    } satisfies Partial<PlayerState>);
    await move(client, state, { currency: "coins", amount: SETTINGS.startingCoins, reason: "start" }, now);
    await renewShops(client, state, now);
  },
  /** Each upgrade of the player's club, for free. */
  club: async (client, state) => {
    const { rowCount } = await client.query(
      `UPDATE clubs SET stadium = least(stadium + $2, $3), coach = least(coach + $2, $3), manager = least(manager + $2, $3)
       WHERE id = (SELECT club_id FROM club_members WHERE account_id = $1)`, [state.accountId, CLUB_LEVELS, SETTINGS.club.upgrades.maxLevel]);
    if (!rowCount) throw new Refusal("no_club");
  },
  /** A match of the player's club, in a minute and a half. */
  match: async (client, state, now) => {
    const { rows: [member] } = await client.query<{ club_id: number | null }>("SELECT club_id FROM club_members WHERE account_id = $1", [state.accountId]);
    if (!member?.club_id) throw new Refusal("no_club");
    await playNow(client, member.club_id, now);
  },
  /** The next round of every league, in a minute. */
  round: async (client, _state, now) => {
    await playAll(client, now, now, SETTINGS.match.welcomeSeconds);
  },
  /** Promotions, then a new season from its first round. */
  season: (client, _state, now) => endSeason(client, now),
} satisfies Record<string, Shortcut>;

/** The leagues of the first day: one above two. */
const FIRST_LEAGUES = "(VALUES (1, 1), (2, 1), (2, 2)) AS league (level, division)";

/**
 * The whole instance as on its first day, for everybody. People keep their account, who they are, their club and what
 * they wrote to others; the players of the game keep their name.
 */
export const resetWorld = (pool: pg.Pool, now: Date): Promise<void> => transaction(pool, async (client) => {
  // Nobody plays, earns or is hired meanwhile. A kick-off takes the season first, then the players.
  await client.query("LOCK TABLE seasons IN EXCLUSIVE MODE");
  await client.query("LOCK TABLE players IN EXCLUSIVE MODE");
  await openOffice(client);
  // The results and the trophies go with their season.
  for (const table of ["matches", "seasons", "league_places", "club_ledger"]) await client.query(`DELETE FROM ${table}`);
  const { rows } = await client.query<{ account_id: number }>("SELECT account_id FROM players ORDER BY account_id");
  for (const { account_id: accountId } of rows) {
    await changeStateIn(client, accountId, now, (state) => SHORTCUTS.reset(client, state, now));
  }
  await client.query(`UPDATE clubs SET ${CLUB}`);
  // The reserve sides came with the leagues that opened since.
  await client.query("DELETE FROM clubs c WHERE game IS NOT NULL AND side > 1 AND NOT EXISTS (SELECT 1 FROM club_members m WHERE m.club_id = c.id)");
  await client.query(
    `INSERT INTO league_places (level, division, slot) SELECT level, division, slot FROM ${FIRST_LEAGUES}, generate_series(0, $1::int - 1) slot`,
    [SETTINGS.league.clubs]);
  await endSeason(client, now);
  // Those outside the leagues too: they come back one day.
  await client.query("UPDATE fictional_players SET talent_points = NULL");
  await renewRanking(client, now);
});
