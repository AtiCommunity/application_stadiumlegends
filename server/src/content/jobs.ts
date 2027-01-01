/** The odd jobs. Their titles and jokes are in the language files of the site. */
export const JOBS = [
  "ball-ironer",
  "bench-warmer",
  "blade-counter",
  "confetti-sorter",
  "corner-flag-walker",
  "crossbar-duster",
  "crowd-noise-tuner",
  "dive-coach",
  "excuse-writer",
  "goalpost-guard",
  "half-time-orange-peeler",
  "lace-untangler",
  "mascot-stand-in",
  "mole-negotiator",
  "offside-line-painter",
  "pie-taster",
  "puddle-inspector",
  "referee-optician",
  "sock-matchmaker",
  "wave-starter",
] as const;

export type Job = (typeof JOBS)[number];
