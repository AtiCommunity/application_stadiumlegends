/** The sides of the clubs at a kick-off. */
import type pg from "pg";
import type { ClubBadge } from "../api.ts";
import { bestOf, readSquads } from "../clubs/lineup.ts";
import { activeSince } from "../clubs/read.ts";
import { CLUBS } from "../content/clubs.ts";
import { elevenNames } from "../content/names.ts";
import { fictionalLevel } from "../game/fiction.ts";
import { FORMATIONS, type Formation } from "../game/formation.ts";
import { pickLineup, skillsIn, worthIn } from "../game/lineup.ts";
import { SETTINGS } from "../game/settings.ts";
import { BEGINNER, sharedLevel, substituteLevel } from "../game/substitutes.ts";
import type { Tactic } from "../game/tactics.ts";
import type { Position } from "../look.ts";
import type { Team } from "./create.ts";

const { fictionalSpread } = SETTINGS.match;

const pick = <T>(values: readonly T[]): T => values[Math.floor(Math.random() * values.length)]!;

/** A fictional player is worth this, give or take the spread. */
export const around = (level: number) => (random: () => number) => level * (1 - fictionalSpread + 2 * fictionalSpread * random());

/** An opponent out of nowhere, other than those. */
export function fictionalTeam(except: (string | null)[], level: number): Team {
  const game = pick(Object.keys(CLUBS).filter((id) => !except.includes(id)));
  return { club: { game, side: 1, name: null, crest: null }, formation: "4-3-3", tactic: "balanced", players: [], substitute: around(level) };
}

export interface Sides {
  teams: Map<number, Team>;
  /** The clubs with an active member. */
  active: number[];
  /** What a usual player is worth: half of the active ones are stronger. */
  level: number;
}

/** The sides of these clubs, or of all those that could play, as they are now. */
export async function readSides(client: pg.PoolClient, clubIds: number[] | "all", now: Date): Promise<Sides> {
  const only = clubIds === "all" ? null : clubIds;
  // Locked first, one by one: whoever deletes their account meanwhile waits, or is not selected.
  const { rows: active } = await client.query<{ account_id: number; club_id: number }>(
    `SELECT account_id, club_id FROM players p JOIN club_members USING (account_id) JOIN accounts a ON a.id = p.account_id
     WHERE last_seen_at >= $1 AND club_id IS NOT NULL AND ($2::bigint[] IS NULL OR club_id = ANY ($2)) ORDER BY account_id FOR KEY SHARE OF p`, [activeSince(now), only]);
  const there = new Set(active.map((row) => row.account_id));
  const ids = [...new Set(active.map((row) => row.club_id))];
  const squads = await readSquads(client, ids, now);
  const { rows: clubs } = await client.query<ClubBadge & { id: number; stadium: number; formation: Formation; tactic: Tactic }>(
    `SELECT id, game, side, name, crest, shirt, stadium, formation, tactic FROM clubs c
     WHERE id = ANY ($1) OR CASE WHEN $2::bigint[] IS NULL THEN EXISTS (SELECT 1 FROM league_places p WHERE p.club_id = c.id) ELSE id = ANY ($2) END
     ORDER BY id`, [ids, only]);
  const { rows: fictional } = await client.query<{ club_id: number; place: number; name: string; form: number; points: number | null; level: number; levels: number }>(
    `SELECT f.club_id, place, f.name, form, talent_points AS points, level, (SELECT max(level) FROM league_places) AS levels
     FROM fictional_players f JOIN league_places p USING (club_id) WHERE club_id = ANY ($1)`, [clubs.map(({ id }) => id)]);

  // Among everybody, whatever the clubs: one strong player must not make their own opponents stronger.
  const { rows: [usual] } = await client.query<{ points: number | null }>(
    `SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY talent_points) AS points
     FROM players JOIN accounts a ON a.id = account_id WHERE last_seen_at >= $1`, [activeSince(now)]);
  const level = Math.max(BEGINNER, (usual!.points ?? 0) / 20);
  const names = new Map(clubs.flatMap(({ id, game }) => (game === null ? [[id, elevenNames(id)] as const] : [])));
  const best = (id: number) => bestOf(squads.get(id)?.candidates ?? []);
  const teams = new Map(clubs.map(({ stadium, formation, tactic, ...club }): [number, Team] => {
    const squad = squads.get(club.id);
    const candidates = squad?.candidates.filter(({ accountId }) => there.has(accountId)) ?? [];
    const lineup = candidates.length > 0 ? pickLineup(candidates, squad!.wishes, FORMATIONS[formation]) : [];
    const players: Team["players"] = FORMATIONS[formation].map((position, place) => {
      const player = candidates.find(({ accountId }) => accountId === lineup[place]);
      return player ? { accountId: player.accountId, name: player.name, strength: worthIn(player, position), skills: skillsIn(player, position), styles: player.styles }
        : club.game === null ? { accountId: null, name: names.get(club.id)![place]!, strength: substituteLevel(best(club.id)) } : null;
    });
    return [club.id, { club, stadium, formation, tactic, players, substitute: around(level) }];
  }));
  for (const { club_id: id, place, name, form, points, level: of, levels } of fictional) {
    // The talent that everybody can see, renewed once a day. Those who arrived since then have none yet.
    const talent = points === null ? Math.round(level * fictionalLevel(of, levels, form)) : points / 20;
    teams.get(id)!.players[place] ??= { accountId: null, name, strength: Math.max(talent, sharedLevel(best(id))) };
  }
  return { teams, active: ids.filter((id) => teams.has(id)), level };
}
