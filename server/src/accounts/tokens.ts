/** Single-use links sent by e-mail. */
import type pg from "pg";
import { SETTINGS } from "../game/settings.ts";
import { fingerprint, randomToken } from "../security/secrets.ts";

const HOUR = 3_600_000;
const LIFETIME = { confirm: SETTINGS.kept.linkHours * HOUR, reset: HOUR };

export type NewToken =
  | { kind: "confirm"; accountId: number; email: string; passwordHash: string }
  | { kind: "reset"; accountId: number };

export async function createToken(pool: pg.Pool, token: NewToken, now: Date): Promise<string> {
  const secret = randomToken();
  const [email, passwordHash] = token.kind === "confirm" ? [token.email, token.passwordHash] : [null, null];
  await pool.query(
    "INSERT INTO tokens (token_hash, account_id, kind, email, password_hash, expires_at) VALUES ($1, $2, $3, $4, $5, $6)",
    [fingerprint(secret), token.accountId, token.kind, email, passwordHash, new Date(now.getTime() + LIFETIME[token.kind])],
  );
  return secret;
}

/** Uses a link up, along with the other links of its account. Null when it is unknown, used or too old. */
export async function useToken(
  client: pg.PoolClient,
  kind: NewToken["kind"],
  secret: string,
  now: Date,
): Promise<{ accountId: number; email: string | null; passwordHash: string | null } | null> {
  const { rows } = await client.query<{ account_id: number; email: string | null; password_hash: string | null }>(
    "DELETE FROM tokens WHERE token_hash = $1 AND kind = $2 AND expires_at > $3 RETURNING account_id, email, password_hash",
    [fingerprint(secret), kind, now],
  );
  const token = rows[0];
  if (!token) return null;
  await client.query("DELETE FROM tokens WHERE account_id = $1", [token.account_id]);
  return { accountId: token.account_id, email: token.email, passwordHash: token.password_hash };
}

export async function deleteOldTokens(pool: pg.Pool, now: Date): Promise<void> {
  await pool.query("DELETE FROM tokens WHERE expires_at <= $1", [now]);
}
