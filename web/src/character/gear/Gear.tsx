import type { FC, ReactNode } from "react";
import { modelOf, type Slot } from "../../../../server/src/game/gear.ts";
import { ACCESSORIES } from "./accessory.tsx";
import { BOOTS } from "./boots.tsx";
import { GLOVES } from "./gloves.tsx";
import { HATS } from "./head.tsx";
import { SHIRTS } from "./shirt.tsx";
import { SHORTS } from "./shorts.tsx";
import { SOCKS } from "./socks.tsx";

const DRAWINGS: Record<Slot, Record<string, FC>> = {
  head: HATS, shirt: SHIRTS, shorts: SHORTS, socks: SOCKS, boots: BOOTS, gloves: GLOVES, accessory: ACCESSORIES,
};

/** Draws an item, or `otherwise` when nothing known is worn in this slot. */
export function Gear({ slot, item, otherwise }: { slot: Slot; item: string | undefined; otherwise?: ReactNode }) {
  const model = item === undefined ? "" : modelOf(item).model;
  const Drawing = Object.hasOwn(DRAWINGS[slot], model) ? DRAWINGS[slot][model] : undefined;
  return Drawing ? <Drawing /> : otherwise;
}
