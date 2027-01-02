/** What players write to each other, out of their clubs. */
import type pg from "pg";
import { keyOf } from "../accounts/nickname.ts";
import type { Letters } from "../api.ts";
import { transaction } from "../db/pool.ts";
import { SETTINGS } from "../game/settings.ts";
import { Refusal } from "../progress/refusal.ts";

const DAY = 86_400_000;
const { inbox, perDay, daysKept } = SETTINGS.letters;

export async function readLetters(pool: pg.Pool, accountId: number): Promise<Letters> {
  const [{ rows: letters }, { rows: blocked }] = await Promise.all([
    pool.query<{ id: number; at: Date; from: string; subject: string; text: string; read: boolean }>(
      `SELECT l.id, l.created_at AS at, nickname AS from, subject, text, read FROM letters l JOIN players ON account_id = sender_id
       WHERE recipient_id = $1 ORDER BY l.id DESC`, [accountId]),
    pool.query<{ nickname: string }>("SELECT nickname FROM blocked_senders b JOIN players p ON p.account_id = sender_id WHERE b.account_id = $1 ORDER BY nickname", [accountId]),
  ]);
  return { letters: letters.map((letter) => ({ ...letter, at: letter.at.toISOString() })), blocked: blocked.map(({ nickname }) => nickname) };
}

export async function countUnread(pool: pg.Pool, accountId: number): Promise<number> {
  const { rows: [found] } = await pool.query<{ unread: number }>("SELECT count(*)::int AS unread FROM letters WHERE recipient_id = $1 AND NOT read", [accountId]);
  return found!.unread;
}

/** False when nobody has this name. */
export function sendLetter(pool: pg.Pool, accountId: number, { to, subject, text }: { to: string; subject: string; text: string }, now: Date): Promise<boolean> {
  return transaction(pool, async (client) => {
    const { rows: [recipient] } = await client.query<{ id: number }>("SELECT account_id AS id FROM players WHERE nickname_key = $1", [keyOf(to)]);
    if (!recipient) return false;
    if (recipient.id === accountId) throw new Refusal("letter_to_oneself");
    // One letter at a time for each sender and each letter box, always in the same order: otherwise many at once would go over the limits.
    await client.query("SELECT 1 FROM players WHERE account_id = ANY ($1) ORDER BY account_id FOR UPDATE", [[accountId, recipient.id]]);
    const { rows: [state] } = await client.query<{ guest: boolean; blocked: boolean; recent: number; waiting: number }>(
      `SELECT (SELECT email IS NULL FROM accounts WHERE id = $1) AS guest,
         EXISTS (SELECT 1 FROM blocked_senders WHERE account_id = $2 AND sender_id = $1) AS blocked,
         (SELECT count(*)::int FROM letters WHERE sender_id = $1 AND created_at > $3) AS recent,
         (SELECT count(*)::int FROM letters WHERE recipient_id = $2) AS waiting`, [accountId, recipient.id, new Date(now.getTime() - DAY)]);
    // Who can come back under another name at once cannot be blocked.
    if (state!.guest) throw new Refusal("guest_letter");
    if (state!.blocked) throw new Refusal("blocked");
    if (state!.recent >= perDay) throw new Refusal("too_many_letters");
    if (state!.waiting >= inbox) throw new Refusal("inbox_full");
    await client.query("INSERT INTO letters (sender_id, recipient_id, subject, text, created_at) VALUES ($1, $2, $3, $4, $5)", [accountId, recipient.id, subject, text, now]);
    return true;
  });
}

export const openLetter = async (pool: pg.Pool, accountId: number, letter: number): Promise<void> => {
  await pool.query("UPDATE letters SET read = true WHERE id = $2 AND recipient_id = $1", [accountId, letter]);
};

export const removeLetter = async (pool: pg.Pool, accountId: number, letter: number): Promise<void> => {
  await pool.query("DELETE FROM letters WHERE id = $2 AND recipient_id = $1", [accountId, letter]);
};

/** Only someone who wrote: blocking never tells whether a name exists. */
export const blockSender = async (pool: pg.Pool, accountId: number, letter: number): Promise<void> => {
  await pool.query(
    "INSERT INTO blocked_senders (account_id, sender_id) SELECT recipient_id, sender_id FROM letters WHERE id = $2 AND recipient_id = $1 ON CONFLICT DO NOTHING", [accountId, letter]);
};

export const unblockSender = async (pool: pg.Pool, accountId: number, nickname: string): Promise<void> => {
  await pool.query("DELETE FROM blocked_senders WHERE account_id = $1 AND sender_id = (SELECT account_id FROM players WHERE nickname_key = $2)", [accountId, keyOf(nickname)]);
};

export async function deleteOldLetters(pool: pg.Pool, now: Date): Promise<void> {
  await pool.query("DELETE FROM letters WHERE created_at < $1", [new Date(now.getTime() - daysKept * DAY)]);
}
