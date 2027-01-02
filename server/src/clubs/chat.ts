/** What the members of a club write to each other. Each answer is the chat to show next, or null for those who are not members. */
import type pg from "pg";
import type { Chat, Progress } from "../api.ts";
import { transaction } from "../db/pool.ts";
import { may, type Role } from "../game/club.ts";
import { SETTINGS } from "../game/settings.ts";
import { Refusal } from "../progress/refusal.ts";

const MINUTE = 60_000;
const DAY = 86_400_000;
const { shown, perMinute, daysKept } = SETTINGS.club.chat;

async function roleIn(db: pg.Pool | pg.PoolClient, accountId: number, clubId: number): Promise<Role | null> {
  const { rows: [member] } = await db.query<{ role: Role }>("SELECT role FROM club_members WHERE account_id = $1 AND club_id = $2", [accountId, clubId]);
  return member?.role ?? null;
}

export async function readChat(pool: pg.Pool, accountId: number, clubId: number): Promise<Chat | null> {
  const role = await roleIn(pool, accountId, clubId);
  if (!role) return null;
  const { rows } = await pool.query<{ id: number; at: Date; nickname: string; text: string; yours: boolean }>(
    `SELECT m.id, m.created_at AS at, nickname, text, account_id = $2 AS yours FROM club_messages m JOIN players USING (account_id)
     WHERE club_id = $1 ORDER BY m.id DESC LIMIT $3`, [clubId, accountId, shown]);
  // The latest first. Asked for every few seconds: only a new one is written down.
  if (rows[0]) await pool.query("UPDATE club_members SET read_message = $3 WHERE account_id = $1 AND club_id = $2 AND read_message < $3", [accountId, clubId, rows[0].id]);
  return { messages: rows.reverse().map((message) => ({ ...message, at: message.at.toISOString(), removable: message.yours || may(role, "moderate") })) };
}

/** What a member has not seen yet. */
export async function readNews(pool: pg.Pool, accountId: number): Promise<Omit<Progress["news"], "letters">> {
  const { rows: [news] } = await pool.query<{ role: Role; chat: boolean; requests: boolean }>(
    `SELECT role, EXISTS (SELECT 1 FROM club_messages c WHERE c.club_id = m.club_id AND c.id > read_message AND c.account_id <> m.account_id) AS chat,
       EXISTS (SELECT 1 FROM club_requests r WHERE r.club_id = m.club_id) AS requests
     FROM club_members m WHERE account_id = $1`, [accountId]);
  return { chat: news?.chat ?? false, requests: news !== undefined && news.requests && may(news.role, "accept") };
}

export async function writeMessage(pool: pg.Pool, accountId: number, clubId: number, text: string, now: Date): Promise<Chat | null> {
  await transaction(pool, async (client) => {
    // One message at a time for each player: otherwise many at once would go over the limit.
    await client.query("SELECT 1 FROM players WHERE account_id = $1 FOR UPDATE", [accountId]);
    if (!await roleIn(client, accountId, clubId)) return;
    const { rows: [last] } = await client.query<{ recent: number }>(
      "SELECT count(*)::int AS recent FROM club_messages WHERE account_id = $1 AND created_at > $2", [accountId, new Date(now.getTime() - MINUTE)]);
    if (last!.recent >= perMinute) throw new Refusal("too_many_messages");
    await client.query("INSERT INTO club_messages (club_id, account_id, text, created_at) VALUES ($1, $2, $3, $4)", [clubId, accountId, text, now]);
  });
  return readChat(pool, accountId, clubId);
}

/** One that is no longer there is already removed. */
export async function removeMessage(pool: pg.Pool, accountId: number, clubId: number, message: number): Promise<Chat | null> {
  const role = await roleIn(pool, accountId, clubId);
  if (!role) return null;
  const { rows: [found] } = await pool.query<{ yours: boolean }>("SELECT account_id = $3 AS yours FROM club_messages WHERE id = $1 AND club_id = $2", [message, clubId, accountId]);
  if (found && !found.yours && !may(role, "moderate")) throw new Refusal("not_allowed");
  if (found) await pool.query("DELETE FROM club_messages WHERE id = $1", [message]);
  return readChat(pool, accountId, clubId);
}

export async function deleteOldMessages(pool: pg.Pool, now: Date): Promise<void> {
  await pool.query("DELETE FROM club_messages WHERE created_at < $1", [new Date(now.getTime() - daysKept * DAY)]);
}
