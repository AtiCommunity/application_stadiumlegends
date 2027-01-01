/** A visit to the physio, on a locked player. */
import type pg from "pg";
import { physioRefusal } from "../game/physio.ts";
import { SETTINGS } from "../game/settings.ts";
import { move, type PlayerState } from "./player.ts";
import { Refusal } from "./refusal.ts";

export async function seePhysio(client: pg.PoolClient, state: PlayerState, now: Date): Promise<void> {
  const refusal = physioRefusal({ energy: Math.floor(state.energy), stars: state.stars, visits: state.physioVisits });
  if (refusal) throw new Refusal(refusal);
  await move(client, state, { currency: "stars", amount: -SETTINGS.physio.stars, reason: "physio" }, now);
  state.energy = Math.min(SETTINGS.energyPerDay, state.energy + SETTINGS.physio.energy);
  state.physioVisits++;
}
