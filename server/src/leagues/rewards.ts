/** What the end of a season brings to the players. */
import type pg from "pg";
import { activeSince } from "../clubs/read.ts";
import { FORMATION } from "../game/formation.ts";
import { parisTime } from "../game/day.ts";
import { SEASON_HOUR, seasonEnd } from "../game/season.ts";
import { SETTINGS } from "../game/settings.ts";
import { ORDER, RANKED } from "../rankings/read.ts";
import type { Season } from "./seasons.ts";

const { rewards: REWARDS, up } = SETTINGS.league;
const DAY = 86_400_000;

/**
 * Writes what each player has won, once the final tables are kept and before the clubs move.
 * Players are only read, never locked: they are paid at their next visit.
 */
export async function awardSeason(client: pg.PoolClient, season: Season, now: Date): Promise<void> {
  // Those of accounts deleted while another season was ending.
  await client.query("DELETE FROM trophies t WHERE NOT EXISTS (SELECT 1 FROM players p WHERE p.account_id = t.account_id)");
  const start = parisTime(season.startsOn, SEASON_HOUR);
  // The server may come back late: nobody loses by that.
  const end = new Date(Math.min(now.getTime(), seasonEnd(season.startsOn).getTime()));
  const active = activeSince(end);
  const award = (kind: "arrivals" | "podium", from: Date | null, last: string, value: number, stars: number) => client.query(
    `WITH ${RANKED}, numbered AS (SELECT id, row_number() OVER (ORDER BY ${ORDER}) AS rank, count(*) OVER () AS total FROM ranked WHERE NOT fictional)
     INSERT INTO trophies (account_id, season_id, kind, rank, stars) SELECT id, $6, $7, rank, $8 FROM numbered WHERE rank <= ${last}`,
    [active, from, null, FORMATION, value, season.id, kind, stars]);
  await award("arrivals", start, "ceil(total * $5::numeric)", REWARDS.arrivals.share, REWARDS.arrivals.stars);
  await award("podium", null, "$5::integer", REWARDS.podium.ranks, REWARDS.podium.stars);
  const since = new Date(Math.max(end.getTime() - REWARDS.memberDays * DAY, start.getTime()));
  for (const [kind, clubs, stars] of [
    ["promoted", `level > 1 AND rank <= ${up}`, REWARDS.promoted],
    ["champion", "level = 1 AND rank = 1", REWARDS.champion],
  ] as const) {
    await client.query(
      `INSERT INTO trophies (account_id, season_id, kind, club, stars)
       SELECT account_id, season_id, $2, club, $3 FROM season_results JOIN club_members USING (club_id) JOIN accounts a ON a.id = account_id
       WHERE season_id = $1 AND ${clubs} AND email IS NOT NULL AND last_seen_at >= $4 AND joined_at <= $5`,
      [season.id, kind, stars, active, since]);
  }
}
