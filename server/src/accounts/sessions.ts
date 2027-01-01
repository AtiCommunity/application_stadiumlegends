import type pg from "pg";
import { SETTINGS } from "../game/settings.ts";
import { fingerprint, randomToken } from "../security/secrets.ts";

const HOUR = 3_600_000;
export const SESSION_SECONDS = SETTINGS.kept.sessionDays * 86_400;

const oldest = (now: Date) => new Date(now.getTime() - SESSION_SECONDS * 1000);

/** Opens a session and answers its token, which only the browser keeps. */
export async function createSession(client: pg.Pool | pg.PoolClient, accountId: number, now: Date): Promise<string> {
  const token = randomToken();
  await client.query("INSERT INTO sessions (token_hash, account_id, created_at, last_seen_at) VALUES ($1, $2, $3, $3)",
    [fingerprint(token), accountId, now]);
  return token;
}

export interface Session {
  accountId: number;
  /** Null: free to play. */
  suspendedUntil: Date | null;
  renewed: boolean;
}

/** The session's account, or null. Notes the visit at most once an hour, and never during a suspension; `renewed` says that it did. */
export async function readSession(
  pool: pg.Pool,
  token: string,
  now: Date,
): Promise<Session | null> {
  const { rows } = await pool.query<{ account_id: number; last_seen_at: Date; suspended_until: Date | null }>(
    `SELECT account_id, s.last_seen_at, CASE WHEN suspended_until > $3 THEN suspended_until END AS suspended_until
     FROM sessions s JOIN accounts a ON a.id = account_id WHERE token_hash = $1 AND s.last_seen_at > $2`, [fingerprint(token), oldest(now), now]);
  const session = rows[0];
  if (!session) return null;
  const renewed = !session.suspended_until && now.getTime() - session.last_seen_at.getTime() >= HOUR;
  if (renewed) {
    await pool.query(
      `WITH seen AS (UPDATE sessions SET last_seen_at = $2 WHERE token_hash = $1)
       UPDATE accounts SET last_seen_at = $2 WHERE id = $3`,
      [fingerprint(token), now, session.account_id],
    );
  }
  return { accountId: session.account_id, suspendedUntil: session.suspended_until, renewed };
}

export async function endSession(pool: pg.Pool, token: string): Promise<void> {
  await pool.query("DELETE FROM sessions WHERE token_hash = $1", [fingerprint(token)]);
}

export async function deleteOldSessions(pool: pg.Pool, now: Date): Promise<void> {
  await pool.query("DELETE FROM sessions WHERE last_seen_at <= $1", [oldest(now)]);
}
