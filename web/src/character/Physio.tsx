/** The physio's room, and who works there. Like the clerk, always the same face. */
import type { Look } from "../../../server/src/look.ts";
import { Portrait } from "./Character.tsx";
import { Group, Ink, INK, Shape } from "./ink.tsx";

const MASSEUR: Look = { skin: 1, head: 2, eyes: 4, nose: 0, mouth: 2, ears: 2, hair: 2, hairColor: 5, facialHair: 1 };

/** Behind the table, the rolling pin at hand. */
export function Masseur() {
  return (
    <>
      <Portrait look={MASSEUR} outfit={{ head: "colander", shirt: "bin-bag" }} />
      <svg className="desk" viewBox="0 0 200 74" aria-hidden="true">
        <Shape d="M14 24H30V90H14ZM170 24H186V90H170Z" fill="#8a5a30" width={4} />
        <Shape d="M-10 8H210V32H-10Z" fill="#3fb6a8" shade="M-10 24H210V36H-10Z" width={4} />
        <Shape d="M-4-6Q-4-14 10-14H44Q56-14 56-4V8H-4Z" fill="#fff" shade="M36-16H60V10H36Z" width={4} />
        <Group x={142} y={-2} rotate={-8}>
          <Shape d="M-46-4H46V4H-46Z" fill="#8a5a30" width={3} />
          <Shape d="M-30-10H30V10H-30Z" fill="#d9a05c" shade="M-30 3H30V12H-30Z" width={4} />
        </Group>
      </svg>
    </>
  );
}

/** Pale tiles, a skeleton chart that nobody has checked, and bottles without labels. */
export function Infirmary() {
  return (
    <svg className="scenery" viewBox="0 0 800 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="800" height="520" fill="#cfe9e4" />
      {Array.from({ length: 9 }, (_, row) => <path key={row} d={`M0 ${row * 60}H800`} stroke="#a3cdc6" strokeWidth="3" />)}
      {Array.from({ length: 14 }, (_, column) => <path key={column} d={`M${column * 60} 0V520`} stroke="#a3cdc6" strokeWidth="3" />)}
      <path d="M0 360H800V520H0Z" fill="#2f7f86" />
      <path d="M0 360H800" stroke={INK} strokeWidth="4" />
      <g transform="translate(400 36) rotate(3) scale(.8)">
        <Shape d="M0 0H170V230H0Z" fill="#fff6dc" width={5} />
        <Shape d="M60 44Q60 20 85 20Q110 20 110 44Q110 58 100 62V72H70V62Q60 58 60 44Z" fill="#fff" width={4} />
        <path d="M76 42V46M94 42V46" stroke={INK} strokeWidth="8" strokeLinecap="round" />
        <Ink strokes={[[85, 74, 88, 110, 85, 150], [58, 92, 85, 78, 112, 92], [62, 110, 85, 98, 108, 110], [66, 128, 85, 118, 104, 128], [85, 150, 70, 180, 64, 210], [85, 150, 100, 176, 122, 190]]} width={7} />
      </g>
      <g transform="translate(540 120)">
        <Shape d="M0 110H220V126H0Z" fill="#8a5a30" width={4} />
        <Shape d="M14 50H54V110H14ZM24 30H44V50H24Z" fill="#8fd14f" shade="M40 26H58V112H40Z" width={4} />
        <Shape d="M76 64H126V110H76ZM90 46H112V64H90Z" fill="#ff8a3d" shade="M108 42H130V112H108Z" width={4} />
        <Shape d="M150 36H190V110H150ZM160 16H180V36H160Z" fill="#b06be0" shade="M176 12H194V112H176Z" width={4} />
      </g>
    </svg>
  );
}
