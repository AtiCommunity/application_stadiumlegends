/** Single matches without points: on arrival, and in the test mode. */
import type pg from "pg";
import type { ClubBadge } from "../api.ts";
import { FORMATION } from "../game/formation.ts";
import { SETTINGS } from "../game/settings.ts";
import type { Position } from "../look.ts";
import { saveMatch } from "./create.ts";
import { around, BEGINNER, fictionalTeam, readSides } from "./teams.ts";

const { welcomeSeconds } = SETTINGS.match;

/** One short match at once for a club, in the test mode. */
export async function playNow(client: pg.PoolClient, clubId: number, now: Date): Promise<void> {
  const { teams, level } = await readSides(client, [clubId], now);
  const team = teams.get(clubId);
  if (team) await saveMatch(client, [team, fictionalTeam([team.club.game], level)], { kind: "friendly", kickOff: now, seconds: welcomeSeconds });
}

/** The friendly that a new player watches on arrival, among beginners. It starts at once, and ends after a minute. */
export async function startWelcomeMatch(
  client: pg.PoolClient,
  { accountId, nickname, position, club }: { accountId: number; nickname: string; position: Position; club: ClubBadge },
  now: Date,
): Promise<void> {
  const place = FORMATION.indexOf(position);
  const players = FORMATION.map((_, index) => (index === place ? { accountId, name: nickname, strength: BEGINNER } : null));
  await saveMatch(client, [{ club, formation: "4-3-3", tactic: "balanced", players, substitute: around(BEGINNER) }, fictionalTeam([club.game], BEGINNER)], { kind: "welcome", kickOff: now, seconds: welcomeSeconds });
}
