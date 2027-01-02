import type { Position } from "../look.ts";

/** The position of each place of a side, from a name such as 4-3-3. */
const places = (name: string): readonly Position[] => {
  const counts = name.split("-").map(Number);
  return ["goalkeeper", ...(["defender", "midfielder", "forward"] as const).flatMap((position, line) => Array.from({ length: counts[line]! }, () => position))];
};

/** What the captains choose from. The site reads it too. */
export const FORMATIONS = {
  "5-4-1": places("5-4-1"),
  "5-3-2": places("5-3-2"),
  "4-5-1": places("4-5-1"),
  "4-4-2": places("4-4-2"),
  "4-3-3": places("4-3-3"),
  "3-5-2": places("3-5-2"),
  "3-4-3": places("3-4-3"),
} as const satisfies Record<string, readonly Position[]>;
export type Formation = keyof typeof FORMATIONS;

/** The usual one, and that of every club run by the game. */
export const FORMATION: readonly Position[] = FORMATIONS["4-3-3"];

/** The same wishes in another formation: everyone keeps their position, and those without room there are left to the assistant. */
export function moveWishes(wishes: readonly (number | null)[], from: Formation, to: Formation): (number | null)[] {
  const moved: (number | null)[] = FORMATIONS[to].map(() => null);
  FORMATIONS[from].forEach((position, place) => {
    const free = FORMATIONS[to].findIndex((other, index) => other === position && moved[index] === null);
    if (free !== -1) moved[free] = wishes[place] ?? null;
  });
  return moved;
}
