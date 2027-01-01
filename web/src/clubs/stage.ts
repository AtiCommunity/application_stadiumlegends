/** The first level of each new look, after the one of level 0. */
const STEPS = [1, 5, 10, 15, 20];

/** Which of the six looks a level of an upgrade shows, from 0. */
export const stageOf = (level: number): number => STEPS.filter((step) => level >= step).length;
