/** Single matches without points: on arrival, against a chosen club, and in the test mode. */
import type pg from "pg";
import type { ClubBadge } from "../api.ts";
import { readCard } from "../clubs/read.ts";
import { transaction } from "../db/pool.ts";
import { gameDay } from "../game/day.ts";
import { FORMATION } from "../game/formation.ts";
import { SETTINGS } from "../game/settings.ts";
import { BEGINNER } from "../game/substitutes.ts";
import type { Position } from "../look.ts";
import { changeState, move } from "../progress/player.ts";
import { Refusal } from "../progress/refusal.ts";
import { saveMatch } from "./create.ts";
import { around, fictionalTeam, readSides } from "./teams.ts";

const { clubSeconds, friendlyStars, welcomeSeconds } = SETTINGS.match;

/** One short match at once for a club, in the test mode: against a club run by the game, as strong as it is shown. */
export async function playNow(client: pg.PoolClient, clubId: number, now: Date): Promise<void> {
  const { rows: [opponent] } = await client.query<{ id: number }>(
    `SELECT id FROM clubs c JOIN league_places ON club_id = id WHERE game IS NOT NULL AND id <> $1
       AND NOT EXISTS (SELECT 1 FROM club_members m WHERE m.club_id = c.id) ORDER BY random() LIMIT 1`, [clubId]);
  const { teams, level } = await readSides(client, [clubId, ...opponent ? [opponent.id] : []], now);
  const team = teams.get(clubId);
  if (team) await saveMatch(client, [team, (opponent && teams.get(opponent.id)) ?? fictionalTeam([team.club.game], level)], { kind: "friendly", kickOff: now, seconds: welcomeSeconds });
}

/**
 * A member pays a star for their club to play this one at once, at home. Answers the number of the match, or null when one of them is gone.
 * The other club did not ask for anything: it plays as it is, but the match neither pays its players nor counts for them.
 */
export async function askFriendly(pool: pg.Pool, accountId: number, opponent: number, now: Date): Promise<number | null> {
  const paid = await changeState(pool, accountId, now, async (state, client) => {
    const { rowCount } = await client.query("SELECT 1 FROM clubs WHERE id = $1", [opponent]);
    if (!rowCount) return null;
    if (!await readCard(client, accountId)) throw new Refusal("no_club");
    if (state.match && state.match.endsAt > now) throw new Refusal("match_running");
    if (state.stars < friendlyStars) throw new Refusal("no_stars");
    const { rows: [club] } = await client.query<{ id: number }>(
      `UPDATE clubs SET friendly_day = $2 WHERE id = (SELECT club_id FROM club_members WHERE account_id = $1) AND friendly_day IS DISTINCT FROM $2 RETURNING id`,
      [accountId, gameDay(now)]);
    if (!club) throw new Refusal("friendly_done");
    if (club.id === opponent) throw new Refusal("not_allowed");
    await move(client, state, { currency: "stars", amount: -friendlyStars, reason: "friendly" }, now);
    return club.id;
  });
  const own = paid?.result ?? null;
  if (own === null) return null;
  // Apart from the payment: a kick-off also locks players one after the other, and nobody may wait for each other.
  return transaction(pool, async (client) => {
    const { teams, level } = await readSides(client, [own, opponent], now);
    const home = teams.get(own);
    if (!home) return null;
    const away = teams.get(opponent) ?? fictionalTeam([home.club.game], level);
    const guests = { ...away, players: away.players.map((player) => player && { ...player, accountId: null }) };
    return saveMatch(client, [home, guests], { kind: "friendly", kickOff: now, seconds: clubSeconds });
  });
}

/** The friendly that a new player watches on arrival, among beginners. It starts at once, and ends after a minute and a half. */
export async function startWelcomeMatch(
  client: pg.PoolClient,
  { accountId, nickname, position, club }: { accountId: number; nickname: string; position: Position; club: ClubBadge },
  now: Date,
): Promise<void> {
  const place = FORMATION.indexOf(position);
  const players = FORMATION.map((_, index) => (index === place ? { accountId, name: nickname, strength: BEGINNER } : null));
  await saveMatch(client, [{ club, formation: "4-3-3", tactic: "balanced", players, substitute: around(BEGINNER) }, fictionalTeam([club.game], BEGINNER)], { kind: "welcome", kickOff: now, seconds: welcomeSeconds });
}
