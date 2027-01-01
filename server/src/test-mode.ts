/** The test mode: shortcuts to try the whole game quickly, only for a private test instance. */
import { randomUUID } from "node:crypto";
import type pg from "pg";
import { ConfigError } from "./config.ts";
import { dayAfter, gameDay } from "./game/day.ts";
import { popularityLevel } from "./game/popularity.ts";
import { createRandom } from "./game/random.ts";
import { SETTINGS } from "./game/settings.ts";
import { drawShop } from "./game/shop.ts";
import { endSeason } from "./leagues/seasons.ts";
import { playNow } from "./matches/friendlies.ts";
import type { Mailer } from "./mail/mailer.ts";
import { renewRanking } from "./rankings/daily.ts";
import { playAll } from "./matches/kickoff.ts";
import { move, type PlayerState } from "./progress/player.ts";

const MARK = "test_mode";
const COINS = 1000;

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

type Shortcut = (client: pg.PoolClient, state: PlayerState, now: Date) => Promise<void>;

export const SHORTCUTS = {
  /** The reward is then collected as usual. */
  finish: async (client, state, now) => {
    await client.query("UPDATE activities SET ends_at = $2 WHERE account_id = $1", [state.accountId, now]);
  },
  coins: (client, state, now) => move(client, state, { currency: "coins", amount: COINS, reason: "test" }, now),
  popularity: async (_client, state) => {
    state.popularity = SETTINGS.popularity[popularityLevel(state.popularity)] ?? state.popularity;
  },
  /** What a new day brings, without moving the clock. */
  day: async (client, state, now) => {
    await renewRanking(client, now);
    await client.query("UPDATE club_members SET left_at = NULL WHERE account_id = $1", [state.accountId]);
    state.energy = SETTINGS.energyPerDay;
    state.physioVisits = 0;
    state.visit.day = dayAfter(gameDay(now), -1);
    state.food = null;
    state.shopItems = drawShop(createRandom(randomUUID()), {
      level: popularityLevel(state.popularity), owned: state.owned.map(({ item }) => item),
    });
  },
  /** A match of the player's club, in a minute. */
  match: async (client, state, now) => {
    const { rows: [member] } = await client.query<{ club_id: number }>("SELECT club_id FROM club_members WHERE account_id = $1", [state.accountId]);
    await playNow(client, member!.club_id, now);
  },
  /** The next round of every league, in a minute. */
  round: async (client, _state, now) => {
    await playAll(client, now, now, SETTINGS.match.welcomeSeconds);
  },
  /** Promotions, then a new season from its first round. */
  season: (client, _state, now) => endSeason(client, now),
} satisfies Record<string, Shortcut>;
