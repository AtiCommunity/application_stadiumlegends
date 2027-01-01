import type pg from "pg";
import type { Player } from "../api.ts";
import { transaction } from "../db/pool.ts";
import type { Look, Position } from "../look.ts";
import { createSession } from "./sessions.ts";

const GUEST_DAYS = 30;

export interface NewPlayer {
  nickname: string;
  key: string;
  position: Position;
  look: Look;
}

const COLUMNS = "nickname, position, look";

export async function readPlayer(pool: pg.Pool, accountId: number): Promise<Player | null> {
  const { rows } = await pool.query<Player>(`SELECT ${COLUMNS} FROM players WHERE account_id = $1`, [accountId]);
  return rows[0] ?? null;
}

export async function nicknameIsFree(pool: pg.Pool, key: string): Promise<boolean> {
  return (await pool.query("SELECT 1 FROM players WHERE nickname_key = $1", [key])).rows.length === 0;
}

/** Creates the guest account, its session and its player together, or nothing at all. */
export async function createGuest(pool: pg.Pool, player: NewPlayer, now: Date): Promise<{ token: string; player: Player } | "nickname_taken"> {
  try {
    return await transaction(pool, async (client) => {
      const { rows } = await client.query<{ id: number }>(
        "INSERT INTO accounts (created_at, last_seen_at) VALUES ($1, $1) RETURNING id", [now]);
      const accountId = rows[0]!.id;
      const created = await client.query<Player>(
        `INSERT INTO players (account_id, nickname, nickname_key, position, look, created_at)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING ${COLUMNS}`,
        [accountId, player.nickname, player.key, player.position, player.look, now],
      );
      return { token: await createSession(client, accountId, now), player: created.rows[0]! };
    });
  } catch (error) {
    // Someone took the nickname between the check and the insertion.
    if (constraintOf(error) === "one_owner_per_nickname") return "nickname_taken";
    throw error;
  }
}

const constraintOf = (error: unknown) =>
  error instanceof Error && "constraint" in error ? error.constraint : undefined;

export async function updatePlayer(
  pool: pg.Pool,
  accountId: number,
  changes: { look?: Look; position?: Position },
): Promise<Player | null> {
  const { rows } = await pool.query<Player>(
    `UPDATE players SET look = coalesce($2, look), position = coalesce($3, position) WHERE account_id = $1 RETURNING ${COLUMNS}`,
    [accountId, changes.look ?? null, changes.position ?? null],
  );
  return rows[0] ?? null;
}

/** Deletes the guests who have not come back for 30 days, with everything they own. Answers how many. */
export async function deleteStaleGuests(pool: pg.Pool, now: Date): Promise<number> {
  const { rowCount } = await pool.query("DELETE FROM accounts WHERE last_seen_at < $1",
    [new Date(now.getTime() - GUEST_DAYS * 86_400_000)]);
  return rowCount ?? 0;
}
