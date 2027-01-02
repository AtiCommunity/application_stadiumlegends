/** A player as everybody sees them. */
import type pg from "pg";
import { readPlayer } from "../accounts/accounts.ts";
import { keyOf } from "../accounts/nickname.ts";
import type { Profile } from "../api.ts";
import { activeSince, withCrest } from "../clubs/read.ts";
import { popularityLevel } from "../game/popularity.ts";
import { SKILLS, talent, type Skills } from "../game/skills.ts";
import { readRecord } from "../matches/record.ts";
import { NEWEST_FIRST } from "../progress/trophies.ts";
import { readStanding } from "../rankings/read.ts";

/** Null when nobody has this nickname, however it is written. */
export async function readProfile(pool: pg.Pool, nickname: string, now: Date): Promise<Profile | null> {
  const { rows: [found] } = await pool.query<{ id: number; points: number; popularity: number; ranked: boolean } & Skills>(
    `SELECT account_id AS id, talent_points AS points, popularity, ${SKILLS.join(", ")}, email IS NOT NULL AND last_seen_at >= $2 AS ranked
     FROM players JOIN accounts a ON a.id = account_id WHERE nickname_key = $1`, [keyOf(nickname), activeSince(now)]);
  if (!found) return null;
  const [player, standing, record, { rows: trophies }] = await Promise.all([
    readPlayer(pool, found.id),
    found.ranked ? readStanding(pool, found.id, now) : null,
    readRecord(pool, found.id, now),
    pool.query<Profile["trophies"][number]>(`SELECT season_id AS season, kind, rank, club FROM trophies WHERE account_id = $1 ORDER BY ${NEWEST_FIRST}`, [found.id]),
  ]);
  return player && {
    ...player,
    talent: talent(found.points),
    skills: Object.fromEntries(SKILLS.map((skill) => [skill, found[skill]])) as Skills,
    rank: standing?.rank ?? null,
    level: popularityLevel(found.popularity),
    record,
    trophies: trophies.map((trophy) => ({ ...trophy, club: trophy.club && withCrest(trophy.club) })),
  };
}
