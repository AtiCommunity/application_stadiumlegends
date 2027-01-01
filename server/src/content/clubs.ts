/** The clubs run by the game. Their names and jokes are in the language files of the site, their symbols in Crest.tsx. */
export interface GameClub {
  /** Outline of the crest: shield, circle, diamond or banner. */
  shape: 0 | 1 | 2 | 3;
  /** The field of the crest, then its pattern. */
  colours: readonly [string, string];
}

export const CLUBS: Readonly<Record<string, GameClub>> = {
  "armchair": { shape: 0, colours: ["#a63d57", "#7c2440"] },
  "offside": { shape: 2, colours: ["#ffd23f", "#f08a24"] },
  "pigeon": { shape: 1, colours: ["#5f86c9", "#3a5b9e"] },
  "drizzle": { shape: 3, colours: ["#3d6f8f", "#274c69"] },
  "cheese": { shape: 1, colours: ["#d9532c", "#a93517"] },
  "bench": { shape: 3, colours: ["#4f9d5d", "#2f7342"] },
  "odd-socks": { shape: 0, colours: ["#8b5fc7", "#613c9c"] },
  "nap": { shape: 1, colours: ["#2f3e7d", "#1e2857"] },
  "woodwork": { shape: 2, colours: ["#35a06a", "#1f7550"] },
  "snail": { shape: 3, colours: ["#e88bb0", "#c45f8c"] },
  "hot-dog": { shape: 2, colours: ["#c7332e", "#931f22"] },
  "mud": { shape: 0, colours: ["#9a6b3f", "#6f4826"] },
  "excuse": { shape: 1, colours: ["#1f8f95", "#146a72"] },
  "empty-cabinet": { shape: 0, colours: ["#3f7fd1", "#285aa3"] },
  "rubber-duck": { shape: 3, colours: ["#58b9dc", "#3290b8"] },
  "flat-tyre": { shape: 2, colours: ["#8d97a8", "#657083"] },
};
