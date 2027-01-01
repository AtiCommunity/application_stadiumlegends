/** Clubs run by players whose president, or everyone, stopped coming. */
import type pg from "pg";
import { transaction } from "../db/pool.ts";
import { dismiss } from "./members.ts";
import { absentSince, activeSince } from "./read.ts";

/** Members seen since this moment, given as a parameter of the query. */
const seen = (since: "$1" | "$2", who = "") =>
  `EXISTS (SELECT 1 FROM club_members m JOIN accounts a ON a.id = m.account_id WHERE club_id = c.id AND last_seen_at >= ${since}::timestamptz ${who})`;

/**
 * Runs `work` on each of these clubs, locked, once it is sure that it still needs it. Answers how many did.
 * In the condition, $1 is when absence begins, and $2 when activity does.
 */
async function onEach(pool: pg.Pool, condition: string, now: Date, work: (client: pg.PoolClient, clubId: number) => Promise<void>): Promise<number> {
  const needed = `SELECT id FROM clubs c WHERE game IS NULL AND $2::timestamptz IS NOT NULL AND ${condition}`;
  const moments = [absentSince(now), activeSince(now)];
  let count = 0;
  for (const { id } of (await pool.query<{ id: number }>(needed, moments)).rows) {
    await transaction(pool, async (client) => {
      await client.query("SELECT 1 FROM clubs WHERE id = $1 FOR UPDATE", [id]);
      if (!(await client.query(`${needed} AND id = $3`, [...moments, id])).rowCount) return;
      await work(client, id);
      count++;
    });
  }
  return count;
}

/** The oldest captain who still comes, otherwise the oldest member, replaces a president who does not. */
export function appointSuccessors(pool: pg.Pool, now: Date): Promise<number> {
  return onEach(pool, `NOT ${seen("$1", "AND role = 'president'")} AND ${seen("$2")}`, now, async (client, clubId) => {
    await client.query("UPDATE club_members SET role = 'member' WHERE club_id = $1 AND role = 'president'", [clubId]);
    await client.query(
      `UPDATE club_members SET role = 'president' WHERE account_id = (
         SELECT account_id FROM club_members JOIN accounts a ON a.id = account_id WHERE club_id = $1 AND last_seen_at >= $2
         ORDER BY role = 'captain' DESC, joined_at, account_id LIMIT 1)`, [clubId, activeSince(now)]);
  });
}

/** Closes the clubs where nobody comes any more: clubs run by the game hire their members. */
export function closeEmptyClubs(pool: pg.Pool, now: Date): Promise<number> {
  return onEach(pool, `NOT ${seen("$1")}`, now, async (client, clubId) => {
    const { rows } = await client.query<{ account_id: number }>("SELECT account_id FROM club_members WHERE club_id = $1 ORDER BY account_id", [clubId]);
    // The club disappears with its last member.
    for (const { account_id: accountId } of rows) await dismiss(client, accountId, clubId, now);
  });
}
