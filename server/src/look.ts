/** What a player looks like. No import here: the site reads this file directly. */

/** Number of choices per feature. A choice is its position in the list, from 0. */
export const LOOK_OPTIONS = {
  skin: 6,
  head: 6,
  eyes: 6,
  nose: 6,
  mouth: 6,
  ears: 4,
  hair: 10,
  hairColor: 8,
  facialHair: 8,
} as const;

export type Feature = keyof typeof LOOK_OPTIONS;
export type Look = Record<Feature, number>;

export const FEATURES = Object.keys(LOOK_OPTIONS) as Feature[];

export const POSITIONS = ["goalkeeper", "defender", "midfielder", "forward"] as const;
export type Position = (typeof POSITIONS)[number];

const isChoice = (feature: Feature, value: unknown) =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 && value < LOOK_OPTIONS[feature];

export function isLook(value: unknown): value is Look {
  if (typeof value !== "object" || value === null) return false;
  return Object.keys(value).length === FEATURES.length
    && FEATURES.every((feature) => isChoice(feature, (value as Partial<Look>)[feature]));
}

/** The same look, with the first choice wherever the saved one does not exist any more. */
export function repairLook(look: Look): Look {
  return Object.fromEntries(
    FEATURES.map((feature) => [feature, isChoice(feature, look[feature]) ? look[feature] : 0]),
  ) as Look;
}

/** `random` answers a number from 0 included to 1 excluded, like Math.random. */
export function randomLook(random: () => number): Look {
  return Object.fromEntries(
    FEATURES.map((feature) => [feature, Math.floor(random() * LOOK_OPTIONS[feature])]),
  ) as Look;
}
