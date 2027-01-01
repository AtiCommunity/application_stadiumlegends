import { createHash, randomBytes } from "node:crypto";
import type pg from "pg";

const HOUR = 3_600_000;
const LIFETIME_DAYS = 90;
export const SESSION_SECONDS = LIFETIME_DAYS * 86_400;

const hash = (token: string) => createHash("sha256").update(token).digest();
const oldest = (now: Date) => new Date(now.getTime() - SESSION_SECONDS * 1000);

/** Opens a session and answers its token, which only the browser keeps. */
export async function createSession(client: pg.Pool | pg.PoolClient, accountId: number, now: Date): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await client.query("INSERT INTO sessions (token_hash, account_id, created_at, last_seen_at) VALUES ($1, $2, $3, $3)",
    [hash(token), accountId, now]);
  return token;
}

/** The session's account, or null. Notes the visit at most once an hour; `renewed` says that it did. */
export async function readSession(
  pool: pg.Pool,
  token: string,
  now: Date,
): Promise<{ accountId: number; renewed: boolean } | null> {
  const { rows } = await pool.query<{ account_id: number; last_seen_at: Date }>(
    "SELECT account_id, last_seen_at FROM sessions WHERE token_hash = $1 AND last_seen_at > $2", [hash(token), oldest(now)]);
  const session = rows[0];
  if (!session) return null;
  const renewed = now.getTime() - session.last_seen_at.getTime() >= HOUR;
  if (renewed) {
    await pool.query(
      `WITH seen AS (UPDATE sessions SET last_seen_at = $2 WHERE token_hash = $1)
       UPDATE accounts SET last_seen_at = $2 WHERE id = $3`,
      [hash(token), now, session.account_id],
    );
  }
  return { accountId: session.account_id, renewed };
}

export async function deleteOldSessions(pool: pg.Pool, now: Date): Promise<void> {
  await pool.query("DELETE FROM sessions WHERE last_seen_at <= $1", [oldest(now)]);
}
