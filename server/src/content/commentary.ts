import type { Action } from "../game/match.ts";

/** Lines of the commentary which cannot be told of a free kick: a slip, a backside, a cross, a nutmeg, an overhead kick… Nor can a tackle. */
export const OPEN_PLAY: Partial<Record<Action, readonly number[]>> = { goal: [3, 5, 7, 8], save: [5], miss: [3, 6, 10], woodwork: [] };
