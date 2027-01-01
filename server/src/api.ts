/** Types shared with the site. No import here: the site reads this file directly. */
export interface Health {
  status: "ok" | "unavailable";
  version: string;
}

/** Languages of the player-facing game. */
export type Locale = "en" | "fr";
