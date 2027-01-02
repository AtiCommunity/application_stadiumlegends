/**
 * Who holds which place. Everything here happens in the hiring office: one person at a time.
 * A club run by the game without any real player gives its place to whoever needs one, and waits outside the leagues.
 */
import { randomUUID } from "node:crypto";
import type pg from "pg";
import { fictionalCountry, fictionalName } from "../content/names.ts";
import { createRandom } from "../game/random.ts";
import { SETTINGS } from "../game/settings.ts";

const HIRING_OFFICE = 727_007;
const { gamePlaces, newcomers } = SETTINGS.club;

/** Until the end of the transaction, nobody else enters a club run by the game or moves one. */
export const openOffice = (client: pg.PoolClient) => client.query("SELECT pg_advisory_xact_lock($1)", [HIRING_OFFICE]);

const SIZE = "(SELECT count(*)::int FROM club_members m WHERE m.club_id = c.id)";
const LOWEST = "p.level = (SELECT max(level) FROM league_places)";
const PLACELESS = "NOT EXISTS (SELECT 1 FROM league_places p WHERE p.club_id = c.id)";

/** Puts clubs run by the game in the empty places: those that wait, then new reserve sides. */
async function fillPlaces(client: pg.PoolClient): Promise<void> {
  const { rows: empty } = await client.query<{ level: number; division: number; slot: number }>(
    "SELECT level, division, slot FROM league_places WHERE club_id IS NULL ORDER BY level, division, slot");
  if (empty.length === 0) return;
  const waiting = `SELECT id FROM clubs c WHERE game IS NOT NULL AND ${PLACELESS}`;
  const missing = empty.length - (await client.query(waiting)).rows.length;
  if (missing > 0) {
    await client.query(
      `INSERT INTO clubs (game, side) SELECT game, last + n FROM (SELECT game, max(side) AS last FROM clubs WHERE game IS NOT NULL GROUP BY game) sides
       CROSS JOIN generate_series(1, $1) n ORDER BY last + n, random() LIMIT $1`, [missing]);
  }
  await client.query(
    `UPDATE league_places p SET club_id = found.id
     FROM (SELECT id, row_number() OVER (ORDER BY random()) AS n FROM (${waiting}) w) found,
       unnest($1::integer[], $2::integer[], $3::integer[]) WITH ORDINALITY AS free (level, division, slot, n)
     WHERE found.n = free.n AND (p.level, p.division, p.slot) = (free.level, free.division, free.slot)`,
    [empty.map(({ level }) => level), empty.map(({ division }) => division), empty.map(({ slot }) => slot)]);
}

/** Twice as many leagues as in the level above. */
async function openLevel(client: pg.PoolClient): Promise<void> {
  await client.query(
    `INSERT INTO league_places (level, division, slot) SELECT lowest + 1, division, slot
     FROM (SELECT max(level) AS lowest FROM league_places) l, generate_series(1, (2 ^ lowest)::int) division, generate_series(0, $1::int - 1) slot`,
    [SETTINGS.league.clubs]);
  await fillPlaces(client);
}

/** Gives this club a place of the lowest level, points included. */
export async function takePlace(client: pg.PoolClient, clubId: number): Promise<void> {
  const { rowCount } = await client.query(
    `UPDATE league_places SET club_id = $1 WHERE (level, division, slot) = (
       SELECT p.level, p.division, p.slot FROM league_places p LEFT JOIN clubs c ON c.id = p.club_id
       WHERE ${LOWEST} AND (c.id IS NULL OR (c.game IS NOT NULL AND ${SIZE} = 0)) ORDER BY c.id IS NOT NULL, random() LIMIT 1)`, [clubId]);
  if (rowCount) return;
  await openLevel(client);
  await takePlace(client, clubId);
}

/**
 * The club run by the game, in the lowest level, that hires the next newcomer. They arrive in small groups,
 * so that nobody is alone, and so that clubs without anyone are left for those who found their own.
 */
export async function findJob(client: pg.PoolClient, except: number | null): Promise<number> {
  await openOffice(client);
  const { rows: [club] } = await client.query<{ id: number }>(
    `SELECT id FROM (SELECT c.id, ${SIZE} AS members FROM clubs c JOIN league_places p ON p.club_id = c.id
       WHERE game IS NOT NULL AND c.id IS DISTINCT FROM $1 AND ${LOWEST}) found
     WHERE members < $2 ORDER BY members >= $3, CASE WHEN members < $3 THEN -members ELSE members END, random() LIMIT 1`,
    [except, gamePlaces, newcomers]);
  if (club) return club.id;
  await openLevel(client);
  return findJob(client, except);
}

/** Eleven players for each club run by the game that has none yet. */
async function nameEveryone(client: pg.PoolClient): Promise<void> {
  const { rows } = await client.query<{ id: number }>(
    `SELECT c.id FROM clubs c JOIN league_places p ON p.club_id = c.id
     WHERE game IS NOT NULL AND NOT EXISTS (SELECT 1 FROM fictional_players f WHERE f.club_id = c.id) ORDER BY c.id`);
  if (rows.length === 0) return;
  const random = createRandom(randomUUID());
  const players = rows.flatMap(({ id }) => {
    const names = new Set<string>();
    while (names.size < gamePlaces) names.add(fictionalName(random));
    // Some clubs are better than others, and their players are not all worth the same.
    const club = 0.1 + 0.8 * random();
    return [...names].map((name, place) => ({ id, place, name, form: club + 0.2 * (random() - 0.5) }));
  });
  await client.query(
    "INSERT INTO fictional_players (club_id, place, name, form) SELECT * FROM unnest($1::bigint[], $2::integer[], $3::text[], $4::real[])",
    [players.map(({ id }) => id), players.map(({ place }) => place), players.map(({ name }) => name), players.map(({ form }) => form)]);
}

/** Also those named before players had a nationality. */
async function giveNationalities(client: pg.PoolClient): Promise<void> {
  const { rows } = await client.query<{ club_id: number; place: number }>("SELECT club_id, place FROM fictional_players WHERE nationality IS NULL ORDER BY club_id, place");
  if (rows.length === 0) return;
  const random = createRandom(randomUUID());
  await client.query(
    `UPDATE fictional_players f SET nationality = t.nationality FROM unnest($1::bigint[], $2::integer[], $3::text[]) AS t (club_id, place, nationality)
     WHERE (f.club_id, f.place) = (t.club_id, t.place)`,
    [rows.map((row) => row.club_id), rows.map(({ place }) => place), rows.map(() => fictionalCountry(random))]);
}

/** Leaves no place empty, and no club with real members without a place. */
export async function arrangePlaces(client: pg.PoolClient): Promise<void> {
  await openOffice(client);
  const { rows } = await client.query<{ id: number }>(`SELECT id FROM clubs c WHERE (game IS NULL OR ${SIZE} > 0) AND ${PLACELESS} ORDER BY id`);
  for (const { id } of rows) await takePlace(client, id);
  await fillPlaces(client);
  await nameEveryone(client);
  await giveNationalities(client);
}
