import { itemOf } from "../../../server/src/game/gear.ts";
import type { Slot } from "../../../server/src/game/gear.ts";
import { finishOf } from "./finish.ts";
import { Finished } from "./Finished.tsx";
import { Gear } from "./gear/Gear.tsx";
import { Palette } from "./ink.tsx";

/** The part of the body where each slot is drawn. */
const FRAMES: Record<Slot, string> = {
  head: "-120 -215 240 170",
  shirt: "-110 -24 220 184",
  shorts: "-96 124 192 100",
  socks: "-84 206 168 64",
  boots: "-116 226 232 78",
  gloves: "-150 120 300 120",
  accessory: "-100 -4 200 190",
};

/** An item on its own, for the shop. Decorative: its name is written next to it. */
export function ItemDrawing({ item }: { item: string }) {
  const known = itemOf(item);
  if (!known) return null;
  return (
    <svg className="item-drawing" viewBox={FRAMES[known.slot]} aria-hidden="true">
      <Palette skin={0} hairColor={0}>
        <Finished finish={finishOf(item)} slot={known.slot}>
          <Gear slot={known.slot} item={item} />
        </Finished>
      </Palette>
    </svg>
  );
}
