import type pg from "pg";
import type { MatchDrink } from "../content/foods.ts";
import { foodOf } from "../game/food.ts";
import { grownAt, outfitOf, totalSkills } from "../game/gear.ts";
import type { Candidate } from "../game/lineup.ts";
import { popularityLevel } from "../game/popularity.ts";
import { SKILLS, talent, talentPoints, type Skills } from "../game/skills.ts";
import type { Styles } from "../game/styles.ts";
import type { Position } from "../look.ts";
import { activeSince } from "./read.ts";

function matchDrink(id: string | null): MatchDrink | null {
  const food = id === null ? null : foodOf(id);
  return food?.kind === "match" ? food : null;
}

export interface Squad {
  /** The active members, those who have been there longest first. */
  candidates: Candidate[];
  /** Who the captains want in each place. */
  wishes: (number | null)[];
}

/** The talent of the best one, as players see it: with their gear. Null: there is nobody. */
export const bestOf = (candidates: readonly Pick<Candidate, "skills" | "outfit" | "position">[]): number | null =>
  candidates.length === 0 ? null : Math.max(...candidates.map(({ skills, outfit, position }) => talent(talentPoints(totalSkills(skills, outfit, position), position))));

/** Who can play now in each of these clubs, as they are at this moment. Clubs without anyone are left out. */
export async function readSquads(db: pg.Pool | pg.PoolClient, clubs: number[], now: Date): Promise<Map<number, Squad>> {
  const { rows } = await db.query<Skills & Styles & {
    club_id: number; place: number | null; account_id: number; nickname: string; position: Position; popularity: number; worn: string[]; drink: string | null;
  }>(
    `SELECT club_id, place, p.account_id, nickname, position, popularity, passing_style AS "passingStyle", tackling_style AS "tacklingStyle", ${SKILLS.join(", ")},
       ARRAY(SELECT item FROM owned_items o WHERE o.account_id = p.account_id AND worn) AS worn,
       CASE WHEN (drinks #>> '{match,until}')::timestamptz > $2 THEN drinks #>> '{match,id}' END AS drink
     FROM club_members m JOIN players p USING (account_id) JOIN accounts a ON a.id = p.account_id
     WHERE club_id = ANY ($1) AND last_seen_at >= $3 ORDER BY joined_at, p.account_id`, [clubs, now, activeSince(now)]);
  const squads = new Map<number, Squad>();
  for (const row of rows) {
    const squad = squads.get(row.club_id) ?? { candidates: [], wishes: Array.from({ length: 11 }, () => null) };
    squads.set(row.club_id, squad);
    if (row.place !== null) squad.wishes[row.place] = row.account_id;
    squad.candidates.push({
      accountId: row.account_id,
      name: row.nickname,
      position: row.position,
      skills: Object.fromEntries(SKILLS.map((skill) => [skill, row[skill]])) as Skills,
      outfit: outfitOf(row.worn.map((item) => grownAt(item, popularityLevel(row.popularity)))),
      drink: matchDrink(row.drink),
      styles: { passingStyle: row.passingStyle, tacklingStyle: row.tacklingStyle },
    });
  }
  return squads;
}
