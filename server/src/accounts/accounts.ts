import type pg from "pg";
import type { Player } from "../api.ts";
import { constraintOf } from "../db/errors.ts";
import { transaction } from "../db/pool.ts";
import { gameDay } from "../game/day.ts";
import { outfitOf } from "../game/gear.ts";
import { SETTINGS } from "../game/settings.ts";
import { SKILLS, STARTING_SKILLS, talentPoints } from "../game/skills.ts";
import type { Look, Position } from "../look.ts";
import { drawClub, startWelcomeMatch } from "../matches/create.ts";
import { changeState, outfitIn } from "../progress/player.ts";
import { createSession } from "./sessions.ts";

const GUEST_DAYS = 30;
const { startingCoins, energyPerDay } = SETTINGS;

export interface NewPlayer {
  nickname: string;
  key: string;
  position: Position;
  look: Look;
}

const COLUMNS = "nickname, position, look, club";

export async function readPlayer(pool: pg.Pool, accountId: number): Promise<Player | null> {
  const { rows: [row] } = await pool.query<Omit<Player, "outfit"> & { worn: string[] }>(
    `SELECT ${COLUMNS}, ARRAY(SELECT item FROM owned_items o WHERE o.account_id = p.account_id AND worn) AS worn
     FROM players p WHERE account_id = $1`, [accountId]);
  if (!row) return null;
  const { worn, ...player } = row;
  return { ...player, outfit: outfitOf(worn) };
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
      const club = drawClub();
      const created = await client.query<Omit<Player, "outfit">>(
        `INSERT INTO players (account_id, nickname, nickname_key, position, look, created_at,
           talent_points, coins, energy, energy_day, club, ${SKILLS.join(", ")})
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, ${SKILLS.map((_, index) => `$${index + 12}`).join(", ")}) RETURNING ${COLUMNS}`,
        [accountId, player.nickname, player.key, player.position, player.look, now,
          talentPoints(STARTING_SKILLS, player.position), startingCoins, energyPerDay, gameDay(now), club, ...SKILLS.map((skill) => STARTING_SKILLS[skill])],
      );
      await client.query("INSERT INTO ledger (account_id, currency, amount, reason, created_at) VALUES ($1, 'coins', $2, 'start', $3)",
        [accountId, startingCoins, now]);
      await startWelcomeMatch(client, { accountId, nickname: player.nickname, position: player.position, club }, now);
      return { token: await createSession(client, accountId, now), player: { ...created.rows[0]!, outfit: {} } };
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
  changes: { look?: Look; position?: Position },
  now: Date,
): Promise<Player | null> {
  const done = await changeState(pool, accountId, now, async (state, client) => {
    state.position = changes.position ?? state.position;
    const { rows } = await client.query<{ nickname: string; look: Look; club: string }>(
      "UPDATE players SET look = coalesce($2, look) WHERE account_id = $1 RETURNING nickname, look, club", [accountId, changes.look ?? null]);
    return { nickname: rows[0]!.nickname, position: state.position, look: rows[0]!.look, outfit: outfitIn(state), club: rows[0]!.club };
  });
  return done?.result ?? null;
}

/** Deletes the guests who have not come back for 30 days, with everything they own. Answers how many. */
export async function deleteStaleGuests(pool: pg.Pool, now: Date): Promise<number> {
  const { rowCount } = await pool.query("DELETE FROM accounts WHERE email IS NULL AND last_seen_at < $1",
    [new Date(now.getTime() - GUEST_DAYS * 86_400_000)]);
  return rowCount ?? 0;
}
