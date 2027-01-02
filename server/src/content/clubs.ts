/** The crests, and the clubs run by the game. Names and jokes are in the language files of the site, drawings in `web/src/matches/`. */
export interface CrestDesign {
  /** Outline: shield, circle, diamond or banner. */
  shape: 0 | 1 | 2 | 3;
  /** An index of `COLOURS`. */
  colours: number;
  /** One of `SYMBOLS`. */
  symbol: string;
}

export const SHAPE_COUNT = 4;

/** The field of the crest, then its pattern. */
export const COLOURS: readonly (readonly [string, string])[] = [
  ["#a63d57", "#7c2440"],
  ["#ffd23f", "#f08a24"],
  ["#5f86c9", "#3a5b9e"],
  ["#3d6f8f", "#274c69"],
  ["#d9532c", "#a93517"],
  ["#4f9d5d", "#2f7342"],
  ["#8b5fc7", "#613c9c"],
  ["#2f3e7d", "#1e2857"],
  ["#35a06a", "#1f7550"],
  ["#e88bb0", "#c45f8c"],
  ["#c7332e", "#931f22"],
  ["#9a6b3f", "#6f4826"],
  ["#1f8f95", "#146a72"],
  ["#3f7fd1", "#285aa3"],
  ["#58b9dc", "#3290b8"],
  ["#8d97a8", "#657083"],
];

/** Each club has its own symbol, which has the same identifier. */
export const CLUBS: Readonly<Record<string, CrestDesign>> = {
  "armchair": { shape: 0, colours: 0, symbol: "armchair" },
  "offside": { shape: 2, colours: 1, symbol: "offside" },
  "pigeon": { shape: 1, colours: 2, symbol: "pigeon" },
  "drizzle": { shape: 3, colours: 3, symbol: "drizzle" },
  "cheese": { shape: 1, colours: 4, symbol: "cheese" },
  "bench": { shape: 3, colours: 5, symbol: "bench" },
  "odd-socks": { shape: 0, colours: 6, symbol: "odd-socks" },
  "nap": { shape: 1, colours: 7, symbol: "nap" },
  "woodwork": { shape: 2, colours: 8, symbol: "woodwork" },
  "snail": { shape: 3, colours: 9, symbol: "snail" },
  "hot-dog": { shape: 2, colours: 10, symbol: "hot-dog" },
  "mud": { shape: 0, colours: 11, symbol: "mud" },
  "excuse": { shape: 1, colours: 12, symbol: "excuse" },
  "empty-cabinet": { shape: 0, colours: 13, symbol: "empty-cabinet" },
  "rubber-duck": { shape: 3, colours: 14, symbol: "rubber-duck" },
  "flat-tyre": { shape: 2, colours: 15, symbol: "flat-tyre" },
  "candle": { shape: 1, colours: 0, symbol: "candle" },
  "cactus": { shape: 3, colours: 1, symbol: "cactus" },
  "traffic-cone": { shape: 2, colours: 2, symbol: "traffic-cone" },
  "submarine": { shape: 0, colours: 3, symbol: "submarine" },
  "goat": { shape: 2, colours: 4, symbol: "goat" },
  "hedgehog": { shape: 0, colours: 5, symbol: "hedgehog" },
  "kite": { shape: 1, colours: 6, symbol: "kite" },
  "octopus": { shape: 2, colours: 7, symbol: "octopus" },
  "gnome": { shape: 3, colours: 8, symbol: "gnome" },
  "iron": { shape: 0, colours: 9, symbol: "iron" },
  "whistle": { shape: 3, colours: 10, symbol: "whistle" },
  "mole": { shape: 1, colours: 11, symbol: "mole" },
  "boomerang": { shape: 2, colours: 12, symbol: "boomerang" },
  "ladder": { shape: 1, colours: 13, symbol: "ladder" },
  "wheelbarrow": { shape: 0, colours: 14, symbol: "wheelbarrow" },
  "kettle": { shape: 3, colours: 15, symbol: "kettle" },
  "scarf": { shape: 2, colours: 0, symbol: "scarf" },
  "anchor": { shape: 0, colours: 1, symbol: "anchor" },
  "noodles": { shape: 3, colours: 2, symbol: "noodles" },
  "moth": { shape: 1, colours: 3, symbol: "moth" },
  "calculator": { shape: 3, colours: 4, symbol: "calculator" },
  "megaphone": { shape: 1, colours: 5, symbol: "megaphone" },
  "toaster": { shape: 2, colours: 6, symbol: "toaster" },
  "balloon": { shape: 3, colours: 7, symbol: "balloon" },
  "pancakes": { shape: 0, colours: 8, symbol: "pancakes" },
  "plunger": { shape: 1, colours: 9, symbol: "plunger" },
  "glasses": { shape: 0, colours: 10, symbol: "glasses" },
  "bathtub": { shape: 2, colours: 11, symbol: "bathtub" },
  "plaster": { shape: 3, colours: 12, symbol: "plaster" },
  "compass": { shape: 2, colours: 13, symbol: "compass" },
  "magnet": { shape: 1, colours: 14, symbol: "magnet" },
  "parachute": { shape: 0, colours: 15, symbol: "parachute" },
};

/** Everyone may draw these on their own crest. */
export const SYMBOLS: readonly string[] = Object.keys(CLUBS);

const isIndex = (value: unknown, count: number): boolean => Number.isInteger(value) && (value as number) >= 0 && (value as number) < count;

/** True for a crest that the site can draw, and nothing more in it. */
export function isCrest(value: unknown): value is CrestDesign {
  if (typeof value !== "object" || value === null) return false;
  const { shape, colours, symbol, ...rest } = value as Record<string, unknown>;
  return isIndex(shape, SHAPE_COUNT) && isIndex(colours, COLOURS.length) && SYMBOLS.includes(symbol as string) && Object.keys(rest).length === 0;
}

export const SHIRT_PATTERNS = ["plain", "stripes", "hoops", "sash", "halves", "chequers", "dots", "chevron"] as const;
export type ShirtPattern = (typeof SHIRT_PATTERNS)[number];

/** What the players of a club wear. */
export interface ShirtDesign {
  pattern: ShirtPattern;
  /** An index of `SHIRT_COLOURS`. */
  colours: number;
  /** The collar and the pattern, another one. */
  trim: number;
}

/** Light and dark sides of a cloth: the colours of the crests, then white and black. */
export const SHIRT_COLOURS: readonly (readonly [string, string])[] = [...COLOURS, ["#ffffff", "#bcc5d6"], ["#3b3947", "#1d1b26"]];

/** True for a shirt that the site can draw, and nothing more in it. */
export function isShirt(value: unknown): value is ShirtDesign {
  if (typeof value !== "object" || value === null) return false;
  const { pattern, colours, trim, ...rest } = value as Record<string, unknown>;
  return (SHIRT_PATTERNS as readonly unknown[]).includes(pattern) && isIndex(colours, SHIRT_COLOURS.length) && isIndex(trim, SHIRT_COLOURS.length) && Object.keys(rest).length === 0;
}
