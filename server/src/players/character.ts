/** A player of the game as everybody sees them: in a club, whoever has a place of its side without being an account. */
import type pg from "pg";
import type { Character, ClubCard } from "../api.ts";
import { bestOf, readSquads } from "../clubs/lineup.ts";
import { benchOf, CARD, FICTIONAL, withCrest, type Fictional } from "../clubs/read.ts";
import { readResults } from "../clubs/results.ts";
import { FORMATIONS, type Formation } from "../game/formation.ts";
import { pickLineup } from "../game/lineup.ts";
import { numberSide } from "../game/numbers.ts";
import { createRandom } from "../game/random.ts";
import { evenSkills } from "../game/skills.ts";
import { USUAL_STYLES } from "../game/styles.ts";
import { randomLook } from "../look.ts";
import { rankOfCharacter } from "../rankings/read.ts";

/** Null when this club has nobody of the kind in this place. */
export async function readCharacter(pool: pg.Pool, clubId: number, place: number, now: Date): Promise<Character | null> {
  const [{ rows: [club] }, { rows: numbers }, { rows: fictional }, squads] = await Promise.all([
    pool.query<ClubCard & { formation: Formation }>(`SELECT ${CARD}, formation FROM clubs c WHERE c.id = $1`, [clubId]),
    pool.query<{ account_id: number; number: number }>("SELECT account_id, number FROM club_members WHERE club_id = $1", [clubId]),
    pool.query<Fictional>(FICTIONAL, [clubId]),
    readSquads(pool, [clubId], now),
  ]);
  if (!club) return null;
  const { formation, ...card } = club;
  const { candidates, wishes } = squads.get(clubId) ?? { candidates: [], wishes: [] };
  const found = benchOf(card, fictional, bestOf(candidates)).find((one) => one.place === place);
  if (!found) return null;
  const { name, talent, nationality } = found;
  const position = FORMATIONS[formation][place]!;
  const numberOf = (member: number | null) => numbers.find((one) => one.account_id === member)?.number ?? null;
  // Whoever has lost their place to a member keeps a profile, with the number they would have.
  const side = pickLineup(candidates, wishes, FORMATIONS[formation]).map(numberOf).with(place, null);
  const [rank, season] = await Promise.all([rankOfCharacter(pool, clubId, place, now), readResults(pool, clubId, now)]);
  return {
    nickname: name,
    position,
    // As they are drawn in a match.
    look: randomLook(createRandom(name)),
    nationality,
    ...USUAL_STYLES,
    outfit: {},
    club: withCrest(card),
    number: numberSide(side, numbers.map(({ number }) => number))[place]!,
    talent,
    skills: evenSkills(talent, position),
    rank,
    season: season && { played: season.played, won: season.won, drawn: season.drawn, lost: season.lost, scored: season.scored, conceded: season.conceded },
  };
}
