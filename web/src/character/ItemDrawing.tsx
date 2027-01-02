import { memo } from "react";
import { itemOf } from "../../../server/src/game/gear.ts";
import type { Slot } from "../../../server/src/game/gear.ts";
import { finishOf } from "./finish.ts";
import { Finished, type Pair } from "./Finished.tsx";
import { Gear } from "./gear/Gear.tsx";
import { Palette } from "./ink.tsx";

/** The part of the body where each slot is drawn. */
const FRAMES: Record<Slot, string> = {
  head: "-120 -215 240 170",
  shirt: "-110 -24 220 184",
  shorts: "-96 124 192 100",
  socks: "-66 188 132 100",
  boots: "-84 200 160 120",
  gloves: "-80 90 160 172",
  accessory: "-100 -4 200 190",
};

/** On a player the two halves are far apart. On their own they stand close, to fill a place as the other items do. */
const PAIRS: Partial<Record<Slot, Pair>> = {
  socks: ["translate(20 -12)", "translate(-20 12)"],
  // Both point the same way, as on a rack.
  boots: ["translate(-88 -18) scale(-1 1)", "translate(-44 18)"],
  gloves: ["translate(62 -22)", "translate(-62 22)"],
};

/** An item on its own, for the shop. Decorative: its name is written next to it. */
export const ItemDrawing = memo(function ItemDrawing({ item }: { item: string }) {
  const known = itemOf(item);
  if (!known) return null;
  return (
    <svg className="item-drawing" viewBox={FRAMES[known.slot]} aria-hidden="true">
      <Palette skin={0} hairColor={0}>
        <Finished finish={finishOf(item)} slot={known.slot} pair={PAIRS[known.slot]}>
          <Gear slot={known.slot} item={item} />
        </Finished>
      </Palette>
    </svg>
  );
});
