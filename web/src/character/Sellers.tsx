/** Who sells the gear and the food. Like the clerk, always the same faces. */
import type { Look } from "../../../server/src/look.ts";
import { Portrait } from "./Character.tsx";

const SELLER: Look = { skin: 3, head: 1, eyes: 2, nose: 4, mouth: 3, ears: 0, hair: 5, hairColor: 0, facialHair: 2 };
const COOK: Look = { skin: 0, head: 4, eyes: 3, nose: 1, mouth: 4, ears: 0, hair: 0, hairColor: 3, facialHair: 3 };

/** Between the shelves of the shop. */
export const Seller = () => <Portrait look={SELLER} outfit={{ head: "propeller-cap", shirt: "holiday-shirt" }} />;

/** Between those of the snack bar. */
export const Cook = () => <Portrait look={COOK} outfit={{ head: "paper-hat", shirt: "pyjama-top", accessory: "sausage-necklace" }} />;
