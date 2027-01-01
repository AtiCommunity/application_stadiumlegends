/** Seasons, from their first round to the promotions. */
import type pg from "pg";
import { transaction } from "../db/pool.ts";
import { leagueKey, moves, seasonEnd, seasonStart, sortTable, type Standing } from "../game/season.ts";
import { arrangePlaces, openOffice } from "./places.ts";
import { awardSeason } from "./rewards.ts";

export interface Season {
  id: number;
  startsOn: string;
  /** How many have kicked off. */
  rounds: number;
}

type Db = pg.Pool | pg.PoolClient;
const CURRENT = `SELECT id, starts_on::text AS "startsOn", rounds FROM seasons WHERE ended_at IS NULL`;

/** Null until the server plays its first season. */
export const readSeason = async (db: Db): Promise<Season | null> => (await db.query<Season>(CURRENT)).rows[0] ?? null;

/** Until the end of the transaction, no other round kicks off and the season does not end. */
export const lockSeason = async (client: pg.PoolClient): Promise<Season | null> => (await client.query<Season>(`${CURRENT} FOR UPDATE`)).rows[0] ?? null;

/** Adds the finished matches to the tables, each of them once. `null`: all of them, even those that go on. */
async function count(client: pg.PoolClient, now: Date | null): Promise<number> {
  const { rows: [done] } = await client.query<{ matches: number }>(
    `WITH done AS (
       UPDATE matches SET counted = true WHERE kind = 'league' AND NOT counted AND ($1::timestamptz IS NULL OR ends_at <= $1)
       RETURNING level, division, home_slot, away_slot, (result->'score'->>0)::int AS home, (result->'score'->>1)::int AS away
     ), sides AS (
       SELECT level, division, home_slot AS slot, home AS own, away AS other FROM done
       UNION ALL SELECT level, division, away_slot, away, home FROM done
     ), sums AS (
       SELECT level, division, slot, count(*) AS played, count(*) FILTER (WHERE own > other) AS won, count(*) FILTER (WHERE own = other) AS drawn,
         count(*) FILTER (WHERE own < other) AS lost, sum(own) AS scored, sum(other) AS conceded FROM sides GROUP BY level, division, slot
     ), changed AS (
       UPDATE league_places p SET played = p.played + s.played, won = p.won + s.won, drawn = p.drawn + s.drawn, lost = p.lost + s.lost,
         scored = p.scored + s.scored, conceded = p.conceded + s.conceded
       FROM sums s WHERE (p.level, p.division, p.slot) = (s.level, s.division, s.slot)
     ) SELECT count(*)::int AS matches FROM done`, [now]);
  return done!.matches;
}

/** Moves the tables forward with the matches that are over. Answers how many. */
export async function countFinished(pool: pg.Pool, now: Date): Promise<number> {
  const { rows } = await pool.query("SELECT 1 FROM matches WHERE kind = 'league' AND NOT counted AND ends_at <= $1 LIMIT 1", [now]);
  if (rows.length === 0) return 0;
  return transaction(pool, async (client) => {
    await openOffice(client);
    return count(client, now);
  });
}

interface Row extends Standing {
  level: number;
  division: number;
}

/** Keeps the final tables, rewards the best, moves the clubs, and starts the next season without any point. */
export async function endSeason(client: pg.PoolClient, now: Date): Promise<void> {
  await arrangePlaces(client);
  const season = await lockSeason(client);
  if (season) {
    await count(client, null);
    const { rows } = await client.query<Row>("SELECT level, division, slot, played, won, drawn, lost, scored, conceded FROM league_places ORDER BY level, division");
    const tables = new Map<string, number[]>();
    for (const place of sortTable(rows)) tables.set(leagueKey(place), [...tables.get(leagueKey(place)) ?? [], place.slot]);
    const ranks = rows.map((row) => tables.get(leagueKey(row))!.indexOf(row.slot) + 1);
    await client.query(
      `INSERT INTO season_results (season_id, level, division, rank, club_id, club, won, drawn, lost, scored, conceded)
       SELECT $1, level, division, r.rank, c.id, jsonb_build_object('game', game, 'side', side, 'name', name, 'crest', crest), won, drawn, lost, scored, conceded
       FROM unnest($2::integer[], $3::integer[], $4::integer[], $5::integer[]) AS r (level, division, slot, rank)
       JOIN league_places p USING (level, division, slot) JOIN clubs c ON c.id = p.club_id`,
      [season.id, rows.map(({ level }) => level), rows.map(({ division }) => division), rows.map(({ slot }) => slot), ranks]);
    await awardSeason(client, season, now);
    const moving = moves(tables, Math.max(...rows.map(({ level }) => level)));
    const column = (end: "from" | "to", key: "level" | "division" | "slot") => moving.map((one) => one[end][key]);
    // The places move, not the clubs they name: whoever closes their club at this very moment blocks nobody.
    await client.query(
      `UPDATE league_places p SET level = m.to_level, division = m.to_division, slot = m.to_slot
       FROM unnest($1::integer[], $2::integer[], $3::integer[], $4::integer[], $5::integer[], $6::integer[]) AS m (level, division, slot, to_level, to_division, to_slot)
       WHERE (p.level, p.division, p.slot) = (m.level, m.division, m.slot)`,
      [column("from", "level"), column("from", "division"), column("from", "slot"), column("to", "level"), column("to", "division"), column("to", "slot")]);
    await client.query("UPDATE league_places SET played = 0, won = 0, drawn = 0, lost = 0, scored = 0, conceded = 0");
    await client.query("UPDATE seasons SET ended_at = $2 WHERE id = $1", [season.id, now]);
  }
  await client.query("INSERT INTO seasons (starts_on) VALUES ($1)", [seasonStart(now)]);
}

const isOver = (season: Season | null, now: Date) => !season || now >= seasonEnd(season.startsOn);

/** Starts the first season, or ends the current one once its time has come. Answers whether it did. */
export async function turnSeason(pool: pg.Pool, now: Date): Promise<boolean> {
  if (!isOver(await readSeason(pool), now)) return false;
  return transaction(pool, async (client) => {
    await openOffice(client);
    // Another server may have done it meanwhile.
    if (!isOver(await readSeason(client), now)) return false;
    await endSeason(client, now);
    return true;
  });
}
