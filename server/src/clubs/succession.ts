/** Clubs run by players whose president, or everyone, stopped coming. */
import type pg from "pg";
import { transaction } from "../db/pool.ts";
import { dismiss } from "./members.ts";
import { activeSince } from "./read.ts";

/** Runs `work` on each of these clubs, locked, once it is sure that it still needs it. Answers how many did. */
async function onEach(pool: pg.Pool, condition: string, since: Date, work: (client: pg.PoolClient, clubId: number) => Promise<void>): Promise<number> {
  const active = (who: string) => `EXISTS (SELECT 1 FROM club_members m JOIN accounts a ON a.id = m.account_id WHERE club_id = c.id AND last_seen_at >= $1 ${who})`;
  const needed = `SELECT id FROM clubs c WHERE game IS NULL AND ${condition.replace("ANYONE", active("")).replace("PRESIDENT", active("AND role = 'president'"))}`;
  let count = 0;
  for (const { id } of (await pool.query<{ id: number }>(needed, [since])).rows) {
    await transaction(pool, async (client) => {
      await client.query("SELECT 1 FROM clubs WHERE id = $1 FOR UPDATE", [id]);
      if (!(await client.query(`${needed} AND id = $2`, [since, id])).rowCount) return;
      await work(client, id);
      count++;
    });
  }
  return count;
}

/** The oldest captain who still comes, otherwise the oldest member, replaces a president who does not. */
export function appointSuccessors(pool: pg.Pool, now: Date): Promise<number> {
  const since = activeSince(now);
  return onEach(pool, "NOT PRESIDENT AND ANYONE", since, async (client, clubId) => {
    await client.query("UPDATE club_members SET role = 'member' WHERE club_id = $1 AND role = 'president'", [clubId]);
    await client.query(
      `UPDATE club_members SET role = 'president' WHERE account_id = (
         SELECT account_id FROM club_members JOIN accounts a ON a.id = account_id WHERE club_id = $1 AND last_seen_at >= $2
         ORDER BY role = 'captain' DESC, joined_at, account_id LIMIT 1)`, [clubId, since]);
  });
}

/** Closes the clubs where nobody comes any more: clubs run by the game hire their members. */
export function closeEmptyClubs(pool: pg.Pool, now: Date): Promise<number> {
  return onEach(pool, "NOT ANYONE", activeSince(now), async (client, clubId) => {
    const { rows } = await client.query<{ account_id: number }>("SELECT account_id FROM club_members WHERE club_id = $1 ORDER BY account_id", [clubId]);
    // The club disappears with its last member.
    for (const { account_id: accountId } of rows) await dismiss(client, accountId, clubId, now);
  });
}
