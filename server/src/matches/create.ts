/** The friendly that a new player watches on arrival. */
import { randomUUID } from "node:crypto";
import type pg from "pg";
import type { ClubBadge } from "../api.ts";
import { copyOf } from "../clubs/read.ts";
import { CLUBS } from "../content/clubs.ts";
import { fictionalName } from "../content/names.ts";
import { matchReward } from "../game/grades.ts";
import { FORMATION, playMatch, type Lineup } from "../game/match.ts";
import { createRandom } from "../game/random.ts";
import { SETTINGS } from "../game/settings.ts";
import { STARTING_SKILLS } from "../game/skills.ts";
import { strength } from "../game/strength.ts";
import type { Position } from "../look.ts";

/** Plays the welcome match of a player who has just been created. It starts at once, and ends after a minute. */
export async function startWelcomeMatch(
  client: pg.PoolClient,
  { accountId, nickname, position, club }: { accountId: number; nickname: string; position: Position; club: ClubBadge },
  now: Date,
): Promise<void> {
  const { welcomeSeconds, welcomeSpread } = SETTINGS.match;
  // Nobody can guess this seed, so nobody can work out the score in advance.
  const random = createRandom(randomUUID());
  const names = new Set([nickname]);
  const newName = (): string => {
    const name = fictionalName(random);
    if (names.has(name)) return newName();
    names.add(name);
    return name;
  };
  const own = strength(STARTING_SKILLS, position, null);
  const team = (): Lineup => ({
    players: FORMATION.map((place) => ({
      name: newName(), position: place, strength: Math.round(own * (1 - welcomeSpread + 2 * welcomeSpread * random())),
    })),
  });
  const [home, away] = [team(), team()];
  const place = FORMATION.indexOf(position);
  home.players[place] = { name: nickname, position, strength: own };
  const result = playMatch(home, away, randomUUID());
  const [scored, conceded] = result.score;
  const reward = matchReward(result.grades[0][place]!, scored > conceded ? "win" : scored < conceded ? "loss" : "draw");

  const others = Object.keys(CLUBS).filter((other) => other !== club.game);
  const rival = { game: others[Math.floor(random() * others.length)]!, side: 1, name: null, crest: null };
  const { rows: [match] } = await client.query<{ id: number }>(
    `INSERT INTO matches (kind, kick_off, ends_at, home_club, away_club, home, away, result)
     VALUES ('welcome', $1, $2, $3, $4, $5, $6, $7) RETURNING id`,
    [now, new Date(now.getTime() + welcomeSeconds * 1000), copyOf(club), rival, home, away, result]);
  await client.query("INSERT INTO match_players (match_id, account_id, side, place, coins, popularity) VALUES ($1, $2, 'home', $3, $4, $5)",
    [match!.id, accountId, place, reward.coins, reward.popularity]);
}
