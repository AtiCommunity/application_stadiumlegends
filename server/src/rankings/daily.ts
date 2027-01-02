/** What a new day changes for everybody. */
import type pg from "pg";
import { activeSince } from "../clubs/read.ts";
import { transaction } from "../db/pool.ts";
import { gameDay } from "../game/day.ts";
import { fictionalLevel } from "../game/fiction.ts";
import { STARTING_SKILLS, talentPoints } from "../game/skills.ts";
import { sharedLevel } from "../game/substitutes.ts";
import { keepRanks } from "./read.ts";

const BEGINNER = talentPoints(STARTING_SKILLS, "forward");

/** Fictional players follow the real ones, then the ranks are kept. */
export async function renewRanking(client: pg.PoolClient, now: Date): Promise<void> {
  const { rows: [active] } = await client.query<{ median: number | null }>(
    `SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY talent_points) AS median
     FROM players JOIN accounts a ON a.id = account_id WHERE last_seen_at >= $1`, [activeSince(now)]);
  const median = Math.max(BEGINNER, active!.median ?? 0);
  const { rows } = await client.query<{ club_id: number; place: number; form: number; level: number; levels: number; best: number | null }>(
    `SELECT club_id, place, form, level, (SELECT max(level) FROM league_places) AS levels, best FROM fictional_players JOIN league_places USING (club_id)
     LEFT JOIN (SELECT club_id, max(talent_points) AS best FROM club_members JOIN players USING (account_id) JOIN accounts a ON a.id = account_id
       WHERE last_seen_at >= $1 GROUP BY club_id) members USING (club_id)`, [activeSince(now)]);
  await client.query(
    `UPDATE fictional_players f SET talent_points = t.points FROM unnest($1::bigint[], $2::integer[], $3::integer[]) AS t (club_id, place, points)
     WHERE (f.club_id, f.place) = (t.club_id, t.place)`,
    [rows.map((row) => row.club_id), rows.map(({ place }) => place), rows.map(({ level, levels, form, best }) => Math.max(Math.round(median * fictionalLevel(level, levels, form)), sharedLevel(best)))]);
  await keepRanks(client, now);
}

/** Once per game day. Answers whether it was this time. */
export async function startDay(pool: pg.Pool, now: Date): Promise<boolean> {
  const day = gameDay(now);
  return transaction(pool, async (client) => {
    const { rowCount } = await client.query("INSERT INTO game_days (day) VALUES ($1) ON CONFLICT DO NOTHING", [day]);
    if (!rowCount) return false;
    await client.query("DELETE FROM game_days WHERE day < $1", [day]);
    await renewRanking(client, now);
    return true;
  });
}
