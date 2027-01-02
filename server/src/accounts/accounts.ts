import type pg from "pg";
import type { Player, PlayerChanges } from "../api.ts";
import { constraintOf } from "../db/errors.ts";
import { transaction } from "../db/pool.ts";
import { gameDay } from "../game/day.ts";
import { grownAt, outfitOf } from "../game/gear.ts";
import { popularityLevel } from "../game/popularity.ts";
import { SETTINGS } from "../game/settings.ts";
import { SKILLS, STARTING_SKILLS, talentPoints } from "../game/skills.ts";
import type { Look, Position } from "../look.ts";
import { hire } from "../clubs/members.ts";
import { readCard } from "../clubs/read.ts";
import { startWelcomeMatch } from "../matches/friendlies.ts";
import { changeState } from "../progress/player.ts";
import { createSession } from "./sessions.ts";

const { startingCoins, energyPerDay } = SETTINGS;

export interface NewPlayer {
  nickname: string;
  key: string;
  position: Position;
  look: Look;
  nationality: string;
}

const COLUMNS = 'nickname, position, look, nationality, passing_style AS "passingStyle", tackling_style AS "tacklingStyle"';

export async function readPlayer(pool: pg.Pool, accountId: number): Promise<Player | null> {
  const { rows: [row] } = await pool.query<Omit<Player, "outfit" | "club" | "words"> & { worn: string[]; words: string | null; popularity: number }>(
    `SELECT ${COLUMNS}, words, popularity, ARRAY(SELECT item FROM owned_items o WHERE o.account_id = p.account_id AND worn) AS worn,
       (SELECT number FROM club_members m WHERE m.account_id = p.account_id) AS number
     FROM players p WHERE account_id = $1`, [accountId]);
  if (!row) return null;
  const { worn, words, popularity, ...player } = row;
  const club = await readCard(pool, accountId);
  return club && { ...player, ...words && { words }, outfit: outfitOf(worn.map((item) => grownAt(item, popularityLevel(popularity)))), club };
}

export async function nicknameIsFree(pool: pg.Pool, key: string): Promise<boolean> {
  return (await pool.query("SELECT 1 FROM players WHERE nickname_key = $1", [key])).rows.length === 0;
}

/** Creates the guest account, its session, its player and their welcome match together, or nothing at all. */
export async function createGuest(pool: pg.Pool, player: NewPlayer, now: Date): Promise<{ token: string; player: Player } | "nickname_taken"> {
  try {
    return await transaction(pool, async (client) => {
      const { rows } = await client.query<{ id: number }>(
        "INSERT INTO accounts (created_at, last_seen_at) VALUES ($1, $1) RETURNING id", [now]);
      const accountId = rows[0]!.id;
      const created = await client.query<Omit<Player, "outfit" | "club" | "number">>(
        `INSERT INTO players (account_id, nickname, nickname_key, position, look, nationality, created_at,
           talent_points, coins, energy, energy_day, energy_at, ${SKILLS.join(", ")})
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $7, ${SKILLS.map((_, index) => `$${index + 12}`).join(", ")}) RETURNING ${COLUMNS}`,
        [accountId, player.nickname, player.key, player.position, player.look, player.nationality, now,
          talentPoints(STARTING_SKILLS, player.position), startingCoins, energyPerDay, gameDay(now), ...SKILLS.map((skill) => STARTING_SKILLS[skill])],
      );
      await client.query("INSERT INTO ledger (account_id, currency, amount, reason, created_at) VALUES ($1, 'coins', $2, 'start', $3)",
        [accountId, startingCoins, now]);
      await hire(client, accountId, now);
      const club = (await readCard(client, accountId))!;
      const { rows: [member] } = await client.query<{ number: number }>("SELECT number FROM club_members WHERE account_id = $1", [accountId]);
      await startWelcomeMatch(client, { accountId, nickname: player.nickname, position: player.position, club }, now);
      return { token: await createSession(client, accountId, now), player: { ...created.rows[0]!, outfit: {}, club, number: member!.number } };
    });
  } catch (error) {
    // Someone took the nickname between the check and the insertion.
    if (constraintOf(error) === "one_owner_per_nickname") return "nickname_taken";
    throw error;
  }
}

/** The talent follows the position. Null when the account has just been deleted. */
export async function updatePlayer(
  pool: pg.Pool,
  accountId: number,
  changes: PlayerChanges,
  now: Date,
): Promise<Player | null> {
  const done = await changeState(pool, accountId, now, async (state, client) => {
    state.position = changes.position ?? state.position;
    if (changes.look) await client.query("UPDATE players SET look = $2 WHERE account_id = $1", [accountId, changes.look]);
    if (changes.passingStyle) await client.query("UPDATE players SET passing_style = $2 WHERE account_id = $1", [accountId, changes.passingStyle]);
    if (changes.tacklingStyle) await client.query("UPDATE players SET tackling_style = $2 WHERE account_id = $1", [accountId, changes.tacklingStyle]);
    if (changes.words !== undefined) await client.query("UPDATE players SET words = nullif($2, '') WHERE account_id = $1", [accountId, changes.words]);
    if (changes.nationality) await client.query("UPDATE players SET nationality = $2 WHERE account_id = $1", [accountId, changes.nationality]);
  });
  return done && readPlayer(pool, accountId);
}

/** Deletes the guests who have not come back in time, with everything they own. Answers how many. */
export async function deleteStaleGuests(pool: pg.Pool, now: Date): Promise<number> {
  const { rowCount } = await pool.query("DELETE FROM accounts WHERE email IS NULL AND last_seen_at < $1",
    [new Date(now.getTime() - SETTINGS.kept.guestDays * 86_400_000)]);
  return rowCount ?? 0;
}
