/** A visit to the physio, on a locked player. */
import type pg from "pg";
import type { Reward } from "../api.ts";
import { physioRefusal } from "../game/physio.ts";
import { SETTINGS } from "../game/settings.ts";
import { move, type PlayerState } from "./player.ts";
import { Refusal } from "./refusal.ts";

/** The energy waits for the player to collect it, like the gains of an activity. */
export async function seePhysio(client: pg.PoolClient, state: PlayerState, now: Date): Promise<void> {
  if (state.physioWaiting > 0 || state.activity?.gains) throw new Refusal("uncollected");
  const refusal = physioRefusal({ energy: Math.floor(state.energy), stars: state.stars, visits: state.physioVisits });
  if (refusal) throw new Refusal(refusal);
  await move(client, state, { currency: "stars", amount: -SETTINGS.physio.stars, reason: "physio" }, now);
  state.physioWaiting = SETTINGS.physio.energy;
  state.physioVisits++;
}

/** Gives the energy of the last visit, once. Null when none waits. */
export function collectPhysio(state: PlayerState): Reward | null {
  const energy = state.physioWaiting;
  if (energy === 0) return null;
  state.energy = Math.min(SETTINGS.energyPerDay, state.energy + energy);
  state.physioWaiting = 0;
  return { kind: "physio", energy };
}
