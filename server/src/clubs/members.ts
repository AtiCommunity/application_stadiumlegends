/**
 * Who belongs to which club. Everyone is always in one: whoever leaves is hired by a club run by the game.
 * Locks are always taken in this order, so that nobody waits for each other: one's own player, a club run by players,
 * the hiring office, then memberships. An action on someone else never locks their player.
 */
import type pg from "pg";
import { transaction } from "../db/pool.ts";
import { constraintOf } from "../db/errors.ts";
import type { CrestDesign } from "../content/clubs.ts";
import { SETTINGS } from "../game/settings.ts";
import { changeState, move } from "../progress/player.ts";
import { Refusal } from "../progress/refusal.ts";
import { waitUntil } from "./read.ts";

const HIRING_OFFICE = 727_007;
const { places, gamePlaces, price } = SETTINGS.club;

const SIZE = "(SELECT count(*)::int FROM club_members m WHERE m.club_id = c.id)";

/** One person at a time enters the clubs run by the game: their members can then be counted. */
const openOffice = (client: pg.PoolClient) => client.query("SELECT pg_advisory_xact_lock($1)", [HIRING_OFFICE]);

/** The club run by the game with the fewest members, other than `except`. A reserve side opens when all are full. */
async function findJob(client: pg.PoolClient, except: number | null): Promise<number> {
  await openOffice(client);
  const { rows: [club] } = await client.query<{ id: number }>(
    `SELECT id FROM (SELECT id, ${SIZE} AS members FROM clubs c WHERE game IS NOT NULL AND id IS DISTINCT FROM $1) found
     WHERE members < $2 ORDER BY members, random() LIMIT 1`, [except, gamePlaces]);
  if (club) return club.id;
  const { rows: [reserve] } = await client.query<{ id: number }>(
    `INSERT INTO clubs (game, side) SELECT game, max(side) + 1 FROM clubs WHERE game IS NOT NULL
     GROUP BY game ORDER BY max(side), random() LIMIT 1 RETURNING id`);
  return reserve!.id;
}

/** A new player's first club. */
export async function hire(client: pg.PoolClient, accountId: number, now: Date): Promise<void> {
  await client.query("INSERT INTO club_members (account_id, club_id, hired, joined_at) VALUES ($1, $2, true, $3)",
    [accountId, await findJob(client, null), now]);
}

/** Only from a club that the game chose, and not too soon after the last one. */
async function checkFree(client: pg.PoolClient, accountId: number, now: Date): Promise<{ guest: boolean }> {
  const { rows: [member] } = await client.query<{ hired: boolean; left_at: Date | null; guest: boolean }>(
    "SELECT hired, left_at, email IS NULL AS guest FROM club_members m JOIN accounts a ON a.id = m.account_id WHERE account_id = $1", [accountId]);
  if (!member?.hired) throw new Refusal("in_club");
  if (waitUntil(member.left_at, now)) throw new Refusal("too_soon");
  return member;
}

/** Moves someone who is free to a club they chose. False when they are not: two simultaneous moves cannot both succeed. */
export async function enter(client: pg.PoolClient, accountId: number, clubId: number, role: "president" | "member", now: Date): Promise<boolean> {
  const { rowCount } = await client.query(
    "UPDATE club_members SET club_id = $2, role = $3, hired = false, joined_at = $4, place = NULL WHERE account_id = $1 AND hired", [accountId, clubId, role, now]);
  if (!rowCount) return false;
  await client.query("DELETE FROM club_requests WHERE account_id = $1", [accountId]);
  return true;
}

/** The members of a locked club cannot become more numerous meanwhile. */
export async function isFull(client: pg.PoolClient, clubId: number): Promise<boolean> {
  const { rows: [club] } = await client.query<{ members: number; game: string | null }>(`SELECT ${SIZE} AS members, game FROM clubs c WHERE id = $1`, [clubId]);
  return club!.members >= (club!.game === null ? places : gamePlaces);
}

/** A club run by the game hires a member of this one, which is locked. They did not choose to leave: no wait. */
export async function dismiss(client: pg.PoolClient, accountId: number, clubId: number, now: Date): Promise<boolean> {
  const { rowCount } = await client.query(
    `UPDATE club_members SET club_id = $3, role = 'member', hired = true, joined_at = $4, place = NULL
     WHERE account_id = $1 AND club_id = $2`, [accountId, clubId, await findJob(client, clubId), now]);
  return rowCount === 1;
}

/** Founds a club and answers its number. Null when the account has just been deleted. */
export async function foundClub(
  pool: pg.Pool,
  accountId: number,
  { name, key, crest, open }: { name: string; key: string; crest: CrestDesign; open: boolean },
  now: Date,
): Promise<number | null> {
  try {
    const done = await changeState(pool, accountId, now, async (state, client) => {
      if ((await checkFree(client, accountId, now)).guest) throw new Refusal("guest");
      const { rows: [club] } = await client.query<{ id: number }>(
        "INSERT INTO clubs (name, name_key, crest, open, founded_at) VALUES ($1, $2, $3, $4, $5) RETURNING id", [name, key, crest, open, now]);
      const first = await client.query("UPDATE players SET founded_club = true WHERE account_id = $1 AND NOT founded_club", [accountId]);
      if (!first.rowCount) {
        if (state.coins < price) throw new Refusal("no_coins");
        await move(client, state, { currency: "coins", amount: -price, reason: "club" }, now);
      }
      if (!await enter(client, accountId, club!.id, "president", now)) throw new Refusal("in_club");
      return club!.id;
    });
    return done?.result ?? null;
  } catch (error) {
    if (constraintOf(error) === "one_club_per_name") throw new Refusal("club_name_taken");
    throw error;
  }
}

/** Joins an open club, or asks a closed one. False when it does not exist. */
export async function joinClub(pool: pg.Pool, accountId: number, clubId: number, now: Date): Promise<boolean> {
  return transaction(pool, async (client) => {
    const { rows: [club] } = await client.query<{ game: string | null; open: boolean }>(
      "SELECT game, open FROM clubs WHERE id = $1 AND game IS NULL FOR UPDATE", [clubId]);
    if (!club) {
      if (!(await client.query("SELECT 1 FROM clubs WHERE id = $1", [clubId])).rowCount) return false;
      await openOffice(client);
    }
    const { guest } = await checkFree(client, accountId, now);
    if (guest && club) throw new Refusal("guest");
    if (await isFull(client, clubId)) throw new Refusal("club_full");
    if (!club || club.open) {
      if (!await enter(client, accountId, clubId, "member", now)) throw new Refusal("in_club");
    } else await client.query("INSERT INTO club_requests (club_id, account_id, asked_at) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING", [clubId, accountId, now]);
    return true;
  });
}

export const withdrawRequest = (pool: pg.Pool, accountId: number, clubId: number) =>
  pool.query("DELETE FROM club_requests WHERE account_id = $1 AND club_id = $2", [accountId, clubId]);

/** Leaves a club that was chosen. */
export async function leaveClub(pool: pg.Pool, accountId: number, now: Date): Promise<void> {
  await transaction(pool, async (client) => {
    const { rows: [member] } = await client.query<{ club_id: number; hired: boolean }>(
      "SELECT club_id, hired FROM club_members WHERE account_id = $1", [accountId]);
    if (!member || member.hired) throw new Refusal("hired");
    await client.query("SELECT 1 FROM clubs WHERE id = $1 AND game IS NULL FOR UPDATE", [member.club_id]);
    // Excluded or already gone meanwhile.
    if (!await dismiss(client, accountId, member.club_id, now)) throw new Refusal("hired");
    await client.query("UPDATE club_members SET left_at = $2 WHERE account_id = $1", [accountId, now]);
  });
}
