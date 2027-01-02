import type pg from "pg";
import { keyOf } from "../accounts/nickname.ts";
import type { NewReport } from "../api.ts";
import { transaction } from "../db/pool.ts";
import { SETTINGS } from "../game/settings.ts";
import { Refusal } from "../progress/refusal.ts";

const DAY = 86_400_000;
const { reportsPerDay, keptDays } = SETTINGS.moderation;

interface Target {
  id: number;
  name: string;
  /** Oneself, one's own club or message, or a club run by the game. */
  excluded: boolean;
  /** Only for a message or a letter. */
  author?: number;
  text?: string;
  /** Not for a message: what the player or the club says about itself. */
  words?: string | null;
}

async function findTarget(client: pg.PoolClient, accountId: number, report: NewReport): Promise<Target | undefined> {
  if (report.kind === "message") {
    // Only those who can read it.
    const { rows: [message] } = await client.query<Target>(
      `SELECT m.id, nickname AS name, m.account_id AS author, text, m.account_id = $1 AS excluded
       FROM club_messages m JOIN players p ON p.account_id = m.account_id JOIN club_members r ON r.club_id = m.club_id AND r.account_id = $1
       WHERE m.id = $2`, [accountId, report.id]);
    return message;
  }
  if (report.kind === "letter") {
    const { rows: [letter] } = await client.query<Target>(
      `SELECT l.id, nickname AS name, sender_id AS author, subject || ': ' || text AS text, false AS excluded
       FROM letters l JOIN players ON account_id = sender_id WHERE l.id = $2 AND recipient_id = $1`, [accountId, report.id]);
    return letter;
  }
  const { rows: [target] } = report.kind === "player"
    ? await client.query<Target>(
      "SELECT account_id AS id, nickname AS name, words, account_id = $1 AS excluded FROM players WHERE nickname_key = $2", [accountId, keyOf(report.name)])
    : await client.query<Target>(
      `SELECT id, coalesce(name, '') AS name, words,
         game IS NOT NULL OR EXISTS (SELECT 1 FROM club_members WHERE club_id = id AND account_id = $1) AS excluded
       FROM clubs WHERE id = $2`, [accountId, report.id]);
  return target;
}

/** Keeps a report for whoever runs the server. Says it again: nothing happens. False when the target does not exist. */
export function addReport(pool: pg.Pool, accountId: number, report: NewReport, now: Date): Promise<boolean> {
  return transaction(pool, async (client) => {
    // One report at a time for each player: otherwise many at once would go over the limit.
    await client.query("SELECT 1 FROM players WHERE account_id = $1 FOR UPDATE", [accountId]);
    const target = await findTarget(client, accountId, report);
    if (!target) return false;
    if (target.excluded) throw new Refusal("not_reportable");
    const { rows: [before] } = await client.query<{ again: boolean; recent: number }>(
      `SELECT coalesce(bool_or(closed_at IS NULL AND kind = $2 AND target_id = $3), false) AS again,
         (count(*) FILTER (WHERE created_at > $4))::int AS recent
       FROM reports WHERE reporter_id = $1`, [accountId, report.kind, target.id, new Date(now.getTime() - DAY)]);
    if (before!.again) return true;
    if (before!.recent >= reportsPerDay) throw new Refusal("too_many_reports");
    await client.query("INSERT INTO reports (kind, target_id, name, reason, reporter_id, created_at, author_id, message, words) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
      [report.kind, target.id, target.name, report.reason, accountId, now, target.author ?? null, target.text ?? null, target.words ?? null]);
    return true;
  });
}

export async function deleteOldReports(pool: pg.Pool, now: Date): Promise<void> {
  await pool.query("DELETE FROM reports WHERE closed_at < $1", [new Date(now.getTime() - keptDays * DAY)]);
}
