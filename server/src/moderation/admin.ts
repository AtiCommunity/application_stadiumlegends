/** What whoever runs the server can do to a name or to a player. Read by admin.ts, never by the site. */
import type pg from "pg";
import { checkNickname, keyOf } from "../accounts/nickname.ts";
import { deleteAccount } from "../accounts/permanent.ts";
import { constraintOf } from "../db/errors.ts";
import { transaction } from "../db/pool.ts";
import { SETTINGS } from "../game/settings.ts";

/** What was asked makes no sense, or is refused. Nothing changed. */
export class Mistake extends Error {
  override name = "Mistake";
}

const DAY = 86_400_000;
const LONGEST = 3650;
const day = (date: Date) => date.toISOString().slice(0, 10);

interface Command {
  args: string;
  about: string;
  run(pool: pg.Pool, args: string[], now: Date): Promise<string>;
}

const note = (client: pg.PoolClient, now: Date, command: string, target: string, detail: string | null = null) =>
  client.query("INSERT INTO admin_log (at, command, target, detail) VALUES ($1, $2, $3, $4)", [now, command, target, detail]);

type Kind = "player" | "club" | "message" | "letter";

const closeReports = async (client: pg.PoolClient, kind: Kind, target: number, now: Date) =>
  (await client.query("UPDATE reports SET closed_at = $3 WHERE kind = $1 AND target_id = $2 AND closed_at IS NULL", [kind, target, now])).rowCount ?? 0;

/** For a decision about a player, and not only about their name. */
async function closeReportsOf(client: pg.PoolClient, player: number, now: Date): Promise<void> {
  await closeReports(client, "player", player, now);
  await client.query("UPDATE reports SET closed_at = $2 WHERE author_id = $1 AND closed_at IS NULL", [player, now]);
}

interface Found {
  id: number;
  nickname: string;
  guest: boolean;
  suspended: boolean;
}

/** Locked until the end of the transaction. */
async function findPlayer(client: pg.PoolClient, nickname: string, now: Date): Promise<Found> {
  const { rows: [player] } = await client.query<Found>(
    `SELECT a.id, nickname, email IS NULL AS guest, coalesce(suspended_until > $2, false) AS suspended
     FROM players JOIN accounts a ON a.id = account_id WHERE nickname_key = $1 FOR UPDATE OF players`, [keyOf(nickname), now]);
  if (!player) throw new Mistake(`No player is called "${nickname}".`);
  return player;
}

/** The new name as the game accepts it. */
function readName(raw: string, max?: number): { nickname: string; key: string } {
  const checked = checkNickname(raw, max);
  if (typeof checked === "string") throw new Mistake(`The new name is refused (${checked}).`);
  return checked;
}

/** `work`, or a clear message when the name belongs to someone else. */
async function unlessTaken(rule: string, work: Promise<string>): Promise<string> {
  try {
    return await work;
  } catch (error) {
    if (constraintOf(error) === rule) throw new Mistake("This name is already taken.");
    throw error;
  }
}

async function listReports(pool: pg.Pool): Promise<string> {
  const { rows } = await pool.query<{ id: number; kind: string; name: string; current: string | null; since: Date; reasons: Record<string, number>; message: string | null; words: string | null }>(
    `SELECT min(id) AS id, kind, (array_agg(name ORDER BY id DESC))[1] AS name, min(since) AS since, jsonb_object_agg(reason, times) AS reasons, min(message) AS message, (array_agg(words ORDER BY id DESC))[1] AS words,
       CASE kind WHEN 'player' THEN (SELECT nickname FROM players WHERE account_id = target_id)
         WHEN 'club' THEN (SELECT c.name FROM clubs c WHERE c.id = target_id) ELSE (SELECT nickname FROM players WHERE account_id = min(author_id)) END AS current
     FROM (SELECT min(id) AS id, kind, target_id, (array_agg(name ORDER BY id DESC))[1] AS name, reason, count(*)::int AS times, min(created_at) AS since, min(author_id) AS author_id, min(message) AS message, (array_agg(words ORDER BY id DESC))[1] AS words
           FROM reports WHERE closed_at IS NULL GROUP BY kind, target_id, reason) by_reason
     GROUP BY kind, target_id ORDER BY sum(times) DESC, min(id)`);
  if (rows.length === 0) return "No open report.";
  return [
    ...rows.map(({ id, kind, name, current, since, reasons, message, words }) => {
      const today = current === null ? " (gone)" : current === name ? "" : ` (now "${current}")`;
      return `${id}  ${kind}${message === null ? "" : " by"} "${name}"${today}: ${Object.entries(reasons).map(([reason, times]) => `${reason} ${times}`).join(", ")}. First on ${day(since)}${message === null ? "" : `\n     ${message}`}${words === null ? "" : `\n     Says: ${words}`}`;
    }),
    "",
    "Then: rename-player, clear-words, rename-club, clear-club-words, suspend, delete-guest, or delete-message and dismiss with the number in front.",
  ].join("\n");
}

async function findReport(client: pg.PoolClient, number: string): Promise<{ kind: Kind; target_id: number; name: string }> {
  const { rows: [report] } = /^\d{1,15}$/.test(number)
    ? await client.query<{ kind: Kind; target_id: number; name: string }>(
      "SELECT kind, target_id, name FROM reports WHERE id = $1 AND closed_at IS NULL", [number])
    : { rows: [] };
  if (!report) throw new Mistake(`No open report has the number ${number}.`);
  return report;
}

const dismissReports = (pool: pg.Pool, number: string, now: Date) => transaction(pool, async (client) => {
  const report = await findReport(client, number);
  const closed = await closeReports(client, report.kind, report.target_id, now);
  await note(client, now, "dismiss", `${report.kind} ${report.name}`);
  return `Reports closed about "${report.name}": ${closed}.`;
});

const deleteMessage = (pool: pg.Pool, number: string, now: Date) => transaction(pool, async (client) => {
  const report = await findReport(client, number);
  if (report.kind !== "message" && report.kind !== "letter") throw new Mistake(`Report ${number} is not about a message.`);
  await client.query(`DELETE FROM ${report.kind === "letter" ? "letters" : "club_messages"} WHERE id = $1`, [report.target_id]);
  await closeReports(client, report.kind, report.target_id, now);
  await note(client, now, "delete-message", report.name);
  return `The message by "${report.name}" is gone.`;
});

const renamePlayer = (pool: pg.Pool, from: string, to: string, now: Date) => unlessTaken("one_owner_per_nickname", transaction(pool, async (client) => {
  const { nickname, key } = readName(to);
  const player = await findPlayer(client, from, now);
  await client.query("UPDATE players SET nickname = $2, nickname_key = $3 WHERE account_id = $1", [player.id, nickname, key]);
  // Line-ups are copies.
  for (const side of ["home", "away"]) {
    await client.query(
      `UPDATE matches SET ${side} = jsonb_set(${side}, ARRAY['players', place::text, 'name'], to_jsonb($2::text))
       FROM match_players p WHERE p.match_id = matches.id AND p.account_id = $1 AND p.side = '${side}'`, [player.id, nickname]);
  }
  await closeReports(client, "player", player.id, now);
  await note(client, now, "rename-player", player.nickname, nickname);
  return `"${player.nickname}" is now called "${nickname}".`;
}));

const clearWords = (pool: pg.Pool, nickname: string, now: Date) => transaction(pool, async (client) => {
  const player = await findPlayer(client, nickname, now);
  await client.query("UPDATE players SET words = NULL WHERE account_id = $1", [player.id]);
  await closeReports(client, "player", player.id, now);
  await note(client, now, "clear-words", player.nickname);
  return `What "${player.nickname}" said about themselves is gone.`;
});

const renameClub = (pool: pg.Pool, from: string, to: string, now: Date) => unlessTaken("one_club_per_name", transaction(pool, async (client) => {
  const { nickname: name, key } = readName(to, SETTINGS.club.nameLength);
  const { rows: [club] } = await client.query<{ id: number; name: string }>("SELECT id, name FROM clubs WHERE name_key = $1 FOR UPDATE", [keyOf(from)]);
  if (!club) throw new Mistake(`No club run by players is called "${from}".`);
  await client.query("UPDATE clubs SET name = $2, name_key = $3 WHERE id = $1", [club.id, name, key]);
  // Matches, seasons and trophies keep copies.
  for (const [table, column] of [["matches", "home_club"], ["matches", "away_club"], ["season_results", "club"], ["trophies", "club"]]) {
    await client.query(`UPDATE ${table} SET ${column} = jsonb_set(${column}, '{name}', to_jsonb($2::text)) WHERE ${column}->>'name' = $1`, [club.name, name]);
  }
  await closeReports(client, "club", club.id, now);
  await note(client, now, "rename-club", club.name, name);
  return `The club "${club.name}" is now called "${name}".`;
}));

const clearClubWords = (pool: pg.Pool, name: string, now: Date) => transaction(pool, async (client) => {
  const { rows: [club] } = await client.query<{ id: number; name: string }>("UPDATE clubs SET words = NULL WHERE name_key = $1 RETURNING id, name", [keyOf(name)]);
  if (!club) throw new Mistake(`No club run by players is called "${name}".`);
  await closeReports(client, "club", club.id, now);
  await note(client, now, "clear-club-words", club.name);
  return `What "${club.name}" said about itself is gone.`;
});

const suspend = (pool: pg.Pool, nickname: string, days: string, now: Date) => transaction(pool, async (client) => {
  if (!/^\d{1,4}$/.test(days) || Number(days) < 1 || Number(days) > LONGEST) throw new Mistake(`The number of days goes from 1 to ${LONGEST}.`);
  const player = await findPlayer(client, nickname, now);
  if (player.guest) throw new Mistake(`"${player.nickname}" plays without an account: a suspension would change nothing. Use delete-guest.`);
  const until = new Date(now.getTime() + Number(days) * DAY);
  // No longer active at once, for the line-ups as for the rankings. Their club only replaces them if it lasts.
  await client.query("UPDATE accounts SET suspended_until = $2, last_seen_at = least(last_seen_at, $3) WHERE id = $1",
    [player.id, until, new Date(now.getTime() - SETTINGS.club.activeDays * DAY - 1)]);
  await closeReportsOf(client, player.id, now);
  await note(client, now, "suspend", player.nickname, `until ${day(until)}`);
  return `"${player.nickname}" is suspended until ${day(until)}.`;
});

const restore = (pool: pg.Pool, nickname: string, now: Date) => transaction(pool, async (client) => {
  const player = await findPlayer(client, nickname, now);
  if (!player.suspended) throw new Mistake(`"${player.nickname}" is not suspended.`);
  await client.query("UPDATE accounts SET suspended_until = NULL, last_seen_at = $2 WHERE id = $1", [player.id, now]);
  await note(client, now, "restore", player.nickname);
  return `"${player.nickname}" can play again.`;
});

async function deleteGuest(pool: pg.Pool, nickname: string, now: Date): Promise<string> {
  const player = await transaction(pool, async (client) => {
    const found = await findPlayer(client, nickname, now);
    if (!found.guest) throw new Mistake(`"${found.nickname}" has an account. Use suspend.`);
    await closeReportsOf(client, found.id, now);
    await note(client, now, "delete-guest", found.nickname);
    return found;
  });
  await deleteAccount(pool, player.id);
  return `"${player.nickname}" is deleted.`;
}

const COMMANDS: Record<string, Command> = {
  reports: { args: "", about: "open reports, the most frequent first", run: (pool) => listReports(pool) },
  dismiss: { args: "<number>", about: "closes the reports about the same name or message, which stays", run: (pool, [number], now) => dismissReports(pool, number!, now) },
  "delete-message": { args: "<number>", about: "removes the reported message, from the chat of its club or from a letter box", run: (pool, [number], now) => deleteMessage(pool, number!, now) },
  "rename-player": { args: "<nickname> <new nickname>", about: "also in past matches", run: (pool, [from, to], now) => renamePlayer(pool, from!, to!, now) },
  "clear-words": { args: "<nickname>", about: "removes what a player says about themselves", run: (pool, [nickname], now) => clearWords(pool, nickname!, now) },
  "rename-club": { args: "<name> <new name>", about: "a club run by players, also in past matches", run: (pool, [from, to], now) => renameClub(pool, from!, to!, now) },
  "clear-club-words": { args: "<name>", about: "removes what a club says about itself", run: (pool, [name], now) => clearClubWords(pool, name!, now) },
  suspend: { args: "<nickname> <days>", about: "a player with an account can no longer play", run: (pool, [nickname, days], now) => suspend(pool, nickname!, days!, now) },
  restore: { args: "<nickname>", about: "ends a suspension", run: (pool, [nickname], now) => restore(pool, nickname!, now) },
  "delete-guest": { args: "<nickname>", about: "a player without an account, for good", run: (pool, [nickname], now) => deleteGuest(pool, nickname!, now) },
};

const USAGE = ["Commands (put quotes around names with a space):", ...Object.entries(COMMANDS).map(([name, { args, about }]) => `  ${`${name} ${args}`.padEnd(42)}${about}`)].join("\n");

/** Runs one command and answers what to print. */
export async function runCommand(pool: pg.Pool, [name, ...args]: string[], now: Date): Promise<string> {
  if (name === undefined) return USAGE;
  const command = Object.hasOwn(COMMANDS, name) ? COMMANDS[name]! : null;
  if (!command) throw new Mistake(USAGE);
  if (args.length !== (command.args.match(/</g) ?? []).length) throw new Mistake(`Usage: ${name} ${command.args}`);
  return command.run(pool, args, now);
}

export async function deleteOldDecisions(pool: pg.Pool, now: Date): Promise<void> {
  await pool.query("DELETE FROM admin_log WHERE at < $1", [new Date(now.getTime() - SETTINGS.moderation.logDays * DAY)]);
}
