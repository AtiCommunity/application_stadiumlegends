import type { MatchDrink } from "../content/foods.ts";
import { POSITIONS, type Position } from "../look.ts";
import { FORMATION } from "./formation.ts";
import { totalSkills, type Outfit } from "./gear.ts";
import type { Skills } from "./skills.ts";
import type { Styles } from "./styles.ts";
import { matchSkills, strength } from "./strength.ts";

export interface Candidate {
  accountId: number;
  name: string;
  /** Without their gear. */
  skills: Skills;
  outfit: Outfit;
  position: Position;
  /** The one that is still active. */
  drink: MatchDrink | null;
  /** Only matters once on the field. */
  styles?: Styles;
}

/** What this player is worth in this position, which also decides what the gear improves. */
export const worthIn = ({ skills, outfit, drink }: Pick<Candidate, "skills" | "outfit" | "drink">, position: Position): number =>
  strength(totalSkills(skills, outfit, position), position, drink);

/** With their gear and their drink. */
export const skillsIn = ({ skills, outfit, drink }: Pick<Candidate, "skills" | "outfit" | "drink">, position: Position): Skills =>
  matchSkills(totalSkills(skills, outfit, position), position, drink);

/** Only decides between equals: everyone prefers their own position. */
const OWN_POSITION = 0.001;

/**
 * The accounts that play, in the order of this formation; null leaves the place to a substitute.
 * Places without a possible wish are shared so that the side is as strong as it can be.
 */
export function pickLineup(candidates: readonly Candidate[], wishes: readonly (number | null)[], formation: readonly Position[] = FORMATION): (number | null)[] {
  const left = new Map(candidates.map((candidate) => [candidate.accountId, candidate]));
  const lineup = formation.map((_, place) => {
    const wish = wishes[place] ?? null;
    return wish !== null && left.delete(wish) ? wish : null;
  });

  const others = [...left.values()];
  const worth = others.map((candidate) =>
    POSITIONS.map((place) => worthIn(candidate, place) + (place === candidate.position ? OWN_POSITION : 0)));
  const known = new Map<string, { total: number; choice: number }>();
  /** The best way to place the candidates from `index` on, with so many places free in each position. -1: stays out. */
  function best(index: number, free: readonly number[]): { total: number; choice: number } {
    if (index === others.length) return { total: 0, choice: -1 };
    const key = `${index} ${free.join()}`;
    let found = known.get(key);
    if (!found) {
      found = { total: best(index + 1, free).total, choice: -1 };
      for (const choice of POSITIONS.keys()) {
        if (!free[choice]) continue;
        const total = worth[index]![choice]! + best(index + 1, free.with(choice, free[choice] - 1)).total;
        if (total > found.total) found = { total, choice };
      }
      known.set(key, found);
    }
    return found;
  }

  let free = POSITIONS.map((position) => formation.filter((other, place) => other === position && lineup[place] === null).length);
  others.forEach(({ accountId }, index) => {
    const { choice } = best(index, free);
    if (choice === -1) return;
    lineup[formation.findIndex((position, place) => position === POSITIONS[choice] && lineup[place] === null)] = accountId;
    free = free.with(choice, free[choice]! - 1);
  });
  return lineup;
}
