/** Types shared with the site, which reads this file directly: it only imports other shared files. */
import type { Look, Position } from "./look.ts";

export interface Health {
  status: "ok" | "unavailable";
  version: string;
}

/** Languages of the player-facing game. */
export type Locale = "en" | "fr";

export interface Player {
  nickname: string;
  position: Position;
  look: Look;
}

/** Who this browser plays as. A guest exists on this browser only. */
export interface Me {
  player: Player | null;
  account: "none" | "guest" | "permanent";
  /** Permanent accounts only. */
  email?: string;
}
