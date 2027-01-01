/** Who sells the gear and the food. Like the clerk, always the same faces. */
import type { Look } from "../../../server/src/look.ts";
import { Portrait } from "./Character.tsx";
import { Ink, INK, Shape } from "./ink.tsx";

const SELLER: Look = { skin: 3, head: 1, eyes: 2, nose: 4, mouth: 3, ears: 0, hair: 5, hairColor: 0, facialHair: 2 };
const COOK: Look = { skin: 0, head: 4, eyes: 3, nose: 1, mouth: 4, ears: 0, hair: 0, hairColor: 3, facialHair: 3 };

/** Between the shelves of the shop. */
export const Seller = () => <Portrait look={SELLER} outfit={{ head: "propeller-cap", shirt: "holiday-shirt" }} />;

/** Behind the counter of the snack bar. */
export function Cook() {
  return (
    <>
      <Portrait look={COOK} outfit={{ head: "paper-hat", shirt: "pyjama-top", accessory: "sausage-necklace" }} />
      <svg className="desk" viewBox="0 0 200 74" aria-hidden="true">
        <Shape d="M-10 14H210V90H-10Z" fill="#e8413a" shade="M-10 50H210V90H-10Z" width={4}>
          {[0, 50, 100, 150, 200].map((x) => <path key={x} d={`M${x} 14h25v76h-25Z`} fill="#fff" />)}
        </Shape>
        <Shape d="M-10 6H210V20H-10Z" fill="#dfe5ee" width={4} />
        <Shape d="M20-16H42L39 8H23Z" fill="#ffcf33" width={3} />
        <Ink strokes={[[26, -12, 27, -4, 28, 5], [36, -12, 35, -4, 34, 5]]} width={3} />
        <Shape d="M140 8Q140-14 164-14Q188-14 188 8Z" fill="#8a4a1f" width={3} light="M146 0Q150-10 164-10L160-4Z" />
      </svg>
    </>
  );
}

/** The snack bar: tiles, a menu nobody has wiped, and a lamp for the flies. */
export function Kitchen() {
  return (
    <svg className="scenery" viewBox="0 0 800 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="800" height="520" fill="#f0d9a8" />
      {Array.from({ length: 9 }, (_, row) => <path key={row} d={`M0 ${row * 60}H800`} stroke="#c9ab72" strokeWidth="3" />)}
      {Array.from({ length: 14 }, (_, column) => <path key={column} d={`M${column * 60} 0V520`} stroke="#c9ab72" strokeWidth="3" />)}
      <path d="M0 360H800V520H0Z" fill="#8c2f1c" />
      <path d="M0 360H800" stroke={INK} strokeWidth="4" />
      <g transform="translate(300 60)">
        <Shape d="M0 0H230V190H0Z" fill="#23352c" width={5} />
        <Ink strokes={[[24, 40, 90, 34, 150, 40], [24, 76, 100, 70, 180, 76], [24, 112, 80, 106, 130, 112], [24, 148, 90, 142, 170, 148]]} width={5} color="#f6f4ea" />
      </g>
      <g transform="translate(600 150)">
        <Shape d="M0 0H150V250H0Z" fill="#dfe5ee" shade="M100-4H156V254H100Z" />
        <path d="M0 90H150M18 30V64M18 116V160" stroke={INK} strokeWidth="5" />
      </g>
    </svg>
  );
}
