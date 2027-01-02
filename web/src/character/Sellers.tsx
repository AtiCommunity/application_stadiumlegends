/** Who sells the gear and the food. The better known the customer, the more serious they are. */
import type { ReactNode } from "react";
import type { Outfit } from "../../../server/src/game/gear.ts";
import type { Look } from "../../../server/src/look.ts";
import type { Tier } from "../tiers.ts";
import { Portrait } from "./Character.tsx";
import { Combed, Glasses, Jacket, Lanyard, Tracksuit } from "./clothes.tsx";

interface Person {
  look: Look;
  outfit?: Outfit;
  costume?: ReactNode;
  /** On the head. */
  wears?: ReactNode;
}

const SELLERS: readonly Person[] = [
  { look: { skin: 1, head: 5, eyes: 4, nose: 1, mouth: 5, ears: 3, hair: 4, hairColor: 4, facialHair: 6 }, outfit: { head: "bobble-hat", shirt: "itchy-jumper", accessory: "bum-bag" } },
  { look: { skin: 3, head: 1, eyes: 2, nose: 4, mouth: 3, ears: 0, hair: 5, hairColor: 0, facialHair: 2 }, outfit: { head: "propeller-cap", shirt: "holiday-shirt" } },
  { look: { skin: 5, head: 2, eyes: 0, nose: 2, mouth: 3, ears: 0, hair: 9, hairColor: 1, facialHair: 0 }, costume: <><Tracksuit fill="#2f6fe0" stripe="#fff" /><Lanyard /></> },
  { look: { skin: 1, head: 0, eyes: 5, nose: 5, mouth: 0, ears: 0, hair: 1, hairColor: 0, facialHair: 3 }, costume: <Jacket fill="#1b1e2b" lapel="#2f3550" tie="#ffcf33" waistcoat="#2f3550" pocket="#ffcf33" />, wears: <><Combed back /><Glasses frame="#ffcf33" /></> },
];

const COOK: Look = { skin: 0, head: 4, eyes: 3, nose: 1, mouth: 4, ears: 0, hair: 0, hairColor: 3, facialHair: 3 };

/** Between the shelves of the shop. */
export function Seller({ tier }: { tier: Tier }) {
  const { look, outfit, costume, wears } = SELLERS[tier]!;
  return <Portrait look={look} outfit={outfit} costume={costume}>{wears}</Portrait>;
}

/** Between those of the snack bar. */
export const Cook = () => <Portrait look={COOK} outfit={{ head: "paper-hat", shirt: "pyjama-top", accessory: "sausage-necklace" }} />;
