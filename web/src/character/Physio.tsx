/** The physio's room, and who works there. Like the clerk, always the same face. */
import type { Player } from "../../../server/src/api.ts";
import type { Look } from "../../../server/src/look.ts";
import { shirtOn } from "../matches/shirts.ts";
import { Drawing } from "./Character.tsx";
import { Group, Ink, INK, Shape } from "./ink.tsx";

const MASSEUR: Look = { skin: 1, head: 2, eyes: 4, nose: 0, mouth: 2, ears: 2, hair: 2, hairColor: 5, facialHair: 1 };

/** One slice for each eye, as in the best hotels. */
const Cucumbers = () => [112, 208].map((x) => (
  <g key={x} transform={`translate(${x} 196)`}>
    <circle r="34" fill="#3f9a28" stroke={INK} strokeWidth="5" />
    <circle r="26" fill="#d6f2a8" />
    <path d="M0-16V-9M14-8L8-4M14 8L8 4M0 16V9M-14 8L-8 4M-14-8L-8-4" stroke="#7fb84a" strokeWidth="5" strokeLinecap="round" />
  </g>
));

/** Carrot juice. The froth is a mystery. */
const Mug = () => (
  <>
    <path d="M18-38Q40-40 38-22Q36-8 18-10" fill="none" stroke={INK} strokeWidth="11" /><path d="M18-38Q40-40 38-22Q36-8 18-10" fill="none" stroke="#dfe5ee" strokeWidth="4" />
    <Shape d="M-22-48H20V0H-22Z" fill="#ff9d1f" light="M-16-44H-8V-6H-16Z" width={4} />
    <Shape d="M-28-46Q-34-62-18-62Q-10-74 2-64Q16-72 20-60Q32-56 26-44Q14-38 8-46Q-2-36-10-46Q-20-38-28-46Z" fill="#fff" width={4} />
  </>
);

const Bolt = () => <Shape d="M6-26L-16 4H-2L-8 26L16-6H2Z" fill="#ffcf33" width={4} />;

/** The player lies down, the rolling pin is at hand. `treatments`: how many since the screen opened, each one in its own way. */
export function Massage({ player, treatments }: { player: Pick<Player, "nickname" | "look" | "club" | "number">; treatments: number }) {
  const treatment = treatments === 0 ? "" : treatments % 2 === 1 ? " rolled" : " jumped-on";
  return (
    // A new key: the same animation starts again.
    <svg key={treatments} className={`massage${treatment}`} viewBox="0 0 320 450" preserveAspectRatio="xMidYMax meet" role="img" aria-label={player.nickname}>
      <g className="masseur">
        <g transform="translate(168 388) scale(.74) translate(-160 -505)"><Drawing look={MASSEUR} outfit={{ head: "colander", shirt: "bin-bag" }} /></g>
      </g>
      <Shape d="M34 360H58V470H34ZM262 360H286V470H262Z" fill="#8a5a30" width={4} />
      <Shape d="M-4 344H324V410H-4Z" fill="#3fb6a8" shade="M-4 384H324V414H-4Z" width={5} />
      <g transform="translate(0 346)">
        <g className="patient">
          <g transform="translate(304 -46) rotate(-90) scale(.55) translate(-160 -505)"><Drawing look={player.look} shirt={shirtOn(player)} /><Cucumbers /></g>
        </g>
      </g>
      <g transform="translate(254 332)">
        <g className="pin">
          <Group scale={0.8}>
            <Shape d="M-58-5H58V5H-58Z" fill="#8a5a30" width={3} />
            <Shape d="M-40-15H40V15H-40Z" fill="#d9a05c" shade="M-40 4H40V17H-40Z" width={4} />
          </Group>
        </g>
      </g>
      <Shape d="M12 428H22V470H12ZM48 428H58V470H48ZM2 420H68V432H2Z" fill="#c9803f" width={4} />
      <g transform="translate(34 420)"><Mug /></g>
      {[[70, 220], [160, 190], [250, 224]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`}><g className="bolt"><Bolt /></g></g>)}
    </svg>
  );
}

/** Blue tiles in the steam, a skeleton chart that nobody has checked, and bottles without labels. */
export function Infirmary() {
  return (
    <svg className="scenery" viewBox="0 0 800 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="800" height="520" fill="#3f9fd6" />
      {Array.from({ length: 54 }, (_, tile) => {
        const [column, row] = [tile % 9, Math.floor(tile / 9)];
        return <path key={tile} d={`M${column * 92 + 5} ${row * 66 + 5}h82v56h-82Z`} fill={(column + row * 2) % 5 === 0 ? "#1f6fb0" : (column + row) % 3 === 0 ? "#8fd0ee" : "#5cb5e2"} />;
      })}
      <path d="M120 0H230L40 360H-70ZM300 0H340L150 360H110ZM620 0H760L570 360H430Z" fill="#fff" opacity=".22" />
      <path d="M0 360H800V520H0Z" fill="#1f5f8f" />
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
