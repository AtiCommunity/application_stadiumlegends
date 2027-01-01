/** What a confirmed address and a password allow. */
import type pg from "pg";
import { transaction } from "../db/pool.ts";
import { constraintOf } from "../db/errors.ts";
import { createSession } from "./sessions.ts";
import { useToken } from "./tokens.ts";

export interface Credentials {
  accountId: number;
  email: string | null;
  passwordHash: string | null;
}

const COLUMNS = `id AS "accountId", email, password_hash AS "passwordHash"`;

export async function findByEmail(pool: pg.Pool, email: string): Promise<Credentials | null> {
  return (await pool.query<Credentials>(`SELECT ${COLUMNS} FROM accounts WHERE email = $1`, [email])).rows[0] ?? null;
}

export async function findById(pool: pg.Pool, accountId: number): Promise<Credentials | null> {
  return (await pool.query<Credentials>(`SELECT ${COLUMNS} FROM accounts WHERE id = $1`, [accountId])).rows[0] ?? null;
}

/** Makes the account of this link permanent. False when the link is no longer valid, or the address was taken meanwhile. */
export async function confirmAccount(pool: pg.Pool, secret: string, now: Date): Promise<boolean> {
  try {
    return await transaction(pool, async (client) => {
      const token = await useToken(client, "confirm", secret, now);
      if (!token) return false;
      await client.query("UPDATE accounts SET email = $2, password_hash = $3 WHERE id = $1",
        [token.accountId, token.email, token.passwordHash]);
      return true;
    });
  } catch (error) {
    if (constraintOf(error) === "one_account_per_email") return false;
    throw error;
  }
}

/** Changes the password, ends every session and opens a new one. Null when the link is no longer valid. */
export async function resetPassword(pool: pg.Pool, secret: string, passwordHash: string, now: Date): Promise<string | null> {
  return transaction(pool, async (client) => {
    const token = await useToken(client, "reset", secret, now);
    if (!token) return null;
    await client.query("UPDATE accounts SET password_hash = $2, last_seen_at = CASE WHEN suspended_until > $3 THEN last_seen_at ELSE $3 END WHERE id = $1", [token.accountId, passwordHash, now]);
    await client.query("DELETE FROM sessions WHERE account_id = $1", [token.accountId]);
    return createSession(client, token.accountId, now);
  });
}

/** Deletes the account and everything that belongs to it. */
export async function deleteAccount(pool: pg.Pool, accountId: number): Promise<void> {
  await transaction(pool, async (client) => {
    // Always the club first, then its members: see clubs/members.ts.
    await client.query("SELECT 1 FROM clubs WHERE id = (SELECT club_id FROM club_members WHERE account_id = $1) FOR UPDATE", [accountId]);
    await client.query("DELETE FROM accounts WHERE id = $1", [accountId]);
  });
}
