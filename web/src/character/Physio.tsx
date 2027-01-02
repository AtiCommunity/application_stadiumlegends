/** The physio's room, and who works there. Both depend on how far the player has come. */
import type { ReactNode } from "react";
import type { Player } from "../../../server/src/api.ts";
import type { Look } from "../../../server/src/look.ts";
import type { Outfit } from "../../../server/src/game/gear.ts";
import { FineWalls, ShedWalls, TopWalls } from "../activities/rooms.tsx";
import { shirtOn } from "../matches/shirts.ts";
import type { Tier } from "../tiers.ts";
import { Drawing } from "./Character.tsx";
import type { Colours } from "./kit.tsx";
import { Group, Ink, INK, Shape } from "./ink.tsx";

/** Buttoned, with what shows who it is. In the space of the character. */
const Tunic = ({ fill, edge, children }: { fill: string; edge: string; children?: ReactNode }) => (
  <>
    <Shape d="M122 322L146 308L160 332L174 308L198 322Q206 380 210 446H110Q114 380 122 322Z" fill={fill} shade="M178 300H214V450H184Z" width={5}>
      <path d="M160 332V450" stroke={edge} strokeWidth="6" />
    </Shape>
    {children}
  </>
);

interface Practice {
  look: Look;
  outfit?: Outfit;
  shirt?: Colours;
  costume?: ReactNode;
  /** The legs of the table, and its top. */
  table: readonly [string, string];
}

/** One for each tier. The first one also does plumbing. */
const PRACTICES: readonly Practice[] = [
  { look: { skin: 1, head: 2, eyes: 4, nose: 0, mouth: 2, ears: 2, hair: 2, hairColor: 5, facialHair: 1 }, outfit: { head: "colander", shirt: "bin-bag" }, table: ["#6e4520", "#a5794a"] },
  { look: { skin: 1, head: 2, eyes: 4, nose: 0, mouth: 2, ears: 2, hair: 2, hairColor: 5, facialHair: 1 }, shirt: ["#ffffff", "#bcc5d6"], costume: <path d="M104 330Q160 392 216 330" fill="none" stroke="#e8413a" strokeWidth="17" strokeLinecap="round" />, table: ["#8a5a30", "#3fb6a8"] },
  {
    look: { skin: 3, head: 1, eyes: 0, nose: 2, mouth: 0, ears: 0, hair: 9, hairColor: 1, facialHair: 0 },
    shirt: ["#4fc4b4", "#2b8a7e"],
    costume: <Tunic fill="#4fc4b4" edge="#2b8a7e"><Shape d="M176 352H202V368H176Z" fill="#fff" width={3.5} /></Tunic>,
    table: ["#8b98b5", "#2f6fb5"],
  },
  {
    look: { skin: 2, head: 0, eyes: 5, nose: 0, mouth: 0, ears: 0, hair: 1, hairColor: 4, facialHair: 3 },
    shirt: ["#ffffff", "#c9d2e0"],
    costume: (
      <Tunic fill="#fff" edge="#c4ccd8">
        <Shape d="M146 308L160 332L174 308L170 352L160 364L150 352Z" fill="#31508f" width={4} />
        <path d="M130 320Q128 372 150 376Q176 378 190 320" fill="none" stroke={INK} strokeWidth="9" /><path d="M130 320Q128 372 150 376Q176 378 190 320" fill="none" stroke="#35d0ff" strokeWidth="4" /><circle cx="152" cy="378" r="10" fill="#c4ccd8" stroke={INK} strokeWidth="4" />
      </Tunic>
    ),
    table: ["#eef2f8", "#1a2547"],
  },
];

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

/** Water, with a slice of something. */
const Glass = () => (
  <>
    <Shape d="M-18-52H18L14 0H-14Z" fill="#cfeaff" light="M-12-48H-4V-4H-9Z" lightOpacity={0.8} width={4}><path d="M-20-34H20V4H-20Z" fill="#8ecbff" /></Shape>
    <circle cx="16" cy="-52" r="12" fill="#ffe14d" stroke={INK} strokeWidth="4" /><path d="M6-46L22-82" stroke="#e8413a" strokeWidth="5" strokeLinecap="round" />
  </>
);

/** For those who sleep while others work on them. */
const SleepMask = ({ fill }: { fill: string }) => (
  <>
    <path d="M58 176H262" stroke={INK} strokeWidth="11" />
    <Shape d="M76 172Q118 150 160 168Q202 150 244 172Q250 228 204 226Q174 222 160 202Q146 222 116 226Q70 228 76 172Z" fill={fill} light="M88 180Q112 166 140 172L136 182Q108 178 92 192Z" width={5} />
  </>
);

const Bolt = () => <Shape d="M6-26L-16 4H-2L-8 26L16-6H2Z" fill="#ffcf33" width={4} />;

/** What works the muscles. */
const Roller = ({ tier }: { tier: Tier }) => {
  if (tier < 2) return <><Shape d="M-58-5H58V5H-58Z" fill="#8a5a30" width={3} /><Shape d="M-40-15H40V15H-40Z" fill="#d9a05c" shade="M-40 4H40V17H-40Z" width={4} /></>;
  if (tier === 2) return <Shape d="M-46-18H46V18H-46Z" fill="#2b8a7e" shade="M-46 6H46V20H-46Z" width={4}><path d="M-34-20V20M-16-20V20M2-20V20M20-20V20M36-20V20" stroke="#4fc4b4" strokeWidth="6" /></Shape>;
  return <><Shape d="M-52-12H14V12H-52Z" fill="#eef2f8" shade="M-52 2H14V14H-52Z" width={4} /><Shape d="M14-18H40Q52 0 40 18H14Z" fill="#35d0ff" width={4} /><path d="M-38 0H-18" stroke="#35d0ff" strokeWidth="6" strokeLinecap="round" /></>;
};

/** The player lies down, the roller is at hand. `treatments`: how many since the screen opened, each one in its own way. Nobody with a diploma jumps on people. */
export function Massage({ player, treatments, tier }: { player: Pick<Player, "nickname" | "look" | "club" | "number">; treatments: number; tier: Tier }) {
  const { look, outfit, shirt, costume, table: [legs, top] } = PRACTICES[tier]!;
  const treatment = treatments === 0 ? "" : treatments % 2 === 1 || tier >= 2 ? " rolled" : " jumped-on";
  return (
    // A new key: the same animation starts again.
    <svg key={treatments} className={`massage${treatment}`} viewBox="0 0 320 450" preserveAspectRatio="xMidYMax meet" role="img" aria-label={player.nickname}>
      <g className="masseur">
        <g transform="translate(168 388) scale(.74) translate(-160 -505)"><Drawing look={look} outfit={outfit} shirt={shirt && { cloth: shirt }} />{costume}</g>
      </g>
      <Shape d="M34 360H58V470H34ZM262 360H286V470H262Z" fill={legs} width={4} />
      <Shape d="M-4 344H324V410H-4Z" fill={top} shade="M-4 384H324V414H-4Z" width={5}>
        {tier === 0 && <path d="M-4 366H324M-4 388H324M90 344V366M210 366V388M130 388V410" stroke="#6e4520" strokeWidth="4" />}
        {tier === 2 && <path d="M-4 350H324V362H-4Z" fill="#fff" />}
        {tier === 3 && <path d="M-4 392H324" stroke="#35d0ff" strokeWidth="6" />}
      </Shape>
      <g transform="translate(0 346)">
        <g className="patient">
          <g transform="translate(304 -46) rotate(-90) scale(.55) translate(-160 -505)">
            <Drawing look={player.look} shirt={shirtOn(player)} />
            {tier < 2 ? <Cucumbers /> : <SleepMask fill={tier === 2 ? "#2b8a7e" : "#1a2547"} />}
          </g>
        </g>
      </g>
      <g transform="translate(254 332)">
        <g className="pin"><Group scale={0.8}><Roller tier={tier} /></Group></g>
      </g>
      <Shape d="M12 428H22V470H12ZM48 428H58V470H48ZM2 420H68V432H2Z" fill={tier < 2 ? "#c9803f" : legs} width={4} />
      <g transform="translate(34 420)">{tier < 2 ? <Mug /> : <Glass />}</g>
      {tier < 3 && [[70, 220], [160, 190], [250, 224]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`}><g className="bolt"><Bolt /></g></g>)}
    </svg>
  );
}

const TILES = { base: "#3f9fd6", dark: "#1f6fb0", light: "#8fd0ee", plain: "#5cb5e2" };

/** The baths of the town: blue tiles in the steam. */
const TiledWalls = () => (
  <>
    <rect width="800" height="520" fill={TILES.base} />
    {Array.from({ length: 54 }, (_, tile) => {
      const [column, row] = [tile % 9, Math.floor(tile / 9)];
      return <path key={tile} d={`M${column * 92 + 5} ${row * 66 + 5}h82v56h-82Z`} fill={(column + row * 2) % 5 === 0 ? TILES.dark : (column + row) % 3 === 0 ? TILES.light : TILES.plain} />;
    })}
    <path d="M120 0H230L40 360H-70ZM300 0H340L150 360H110ZM620 0H760L570 360H430Z" fill="#fff" opacity=".22" />
  </>
);

/** A skeleton that nobody has checked. */
const Chart = () => (
  <g transform="translate(400 36) rotate(3) scale(.8)">
    <Shape d="M0 0H170V230H0Z" fill="#fff6dc" width={5} />
    <Shape d="M60 44Q60 20 85 20Q110 20 110 44Q110 58 100 62V72H70V62Q60 58 60 44Z" fill="#fff" width={4} />
    <path d="M76 42V46M94 42V46" stroke={INK} strokeWidth="8" strokeLinecap="round" />
    <Ink strokes={[[85, 74, 88, 110, 85, 150], [58, 92, 85, 78, 112, 92], [62, 110, 85, 98, 108, 110], [66, 128, 85, 118, 104, 128], [85, 150, 70, 180, 64, 210], [85, 150, 100, 176, 122, 190]]} width={7} />
  </g>
);

/** The same one, checked. */
const Anatomy = ({ screen }: { screen: boolean }) => {
  const line = screen ? "#35d0ff" : "#b3434a";
  return (
    <g transform="translate(408 84) scale(.72)">
      <Shape d="M0 0H170V230H0Z" fill={screen ? "#0c1428" : "#fff"} width={5} />
      <circle cx="85" cy="42" r="19" fill={screen ? "none" : "#e8848a"} stroke={line} strokeWidth="6" />
      <path d="M85 62V136M50 148V96Q52 78 85 76Q118 78 120 96V148M85 136L66 212M85 136L104 212" fill="none" stroke={line} strokeWidth={screen ? 7 : 15} strokeLinecap="round" strokeLinejoin="round" />
      {screen ? <path d="M85 104h.1M70 184h.1M120 120h.1" stroke="#ffcf33" strokeWidth="14" strokeLinecap="round" /> : <path d="M12 60H40M12 110H36M130 180H158M130 60H158" stroke="#8b98b5" strokeWidth="5" strokeLinecap="round" />}
    </g>
  );
};

/** Bottles without labels. */
const Shelf = () => (
  <g transform="translate(540 120)">
    <Shape d="M0 110H220V126H0Z" fill="#8a5a30" width={4} />
    <Shape d="M14 50H54V110H14ZM24 30H44V50H24Z" fill="#8fd14f" shade="M40 26H58V112H40Z" width={4} />
    <Shape d="M76 64H126V110H76ZM90 46H112V64H90Z" fill="#ff8a3d" shade="M108 42H130V112H108Z" width={4} />
    <Shape d="M150 36H190V110H150ZM160 16H180V36H160Z" fill="#b06be0" shade="M176 12H194V112H176Z" width={4} />
  </g>
);

/** They have labels now, and a door that locks. */
const Cabinet = ({ dark }: { dark: boolean }) => (
  <g transform="translate(556 90)">
    <Shape d="M0 0H206V190H0Z" fill={dark ? "#39456e" : "#fff"} shade="M180 0H210V194H180Z" width={5} />
    <path d="M12 12H92V178H12ZM104 12H184V178H104Z" fill={dark ? "#16203f" : "#d6ecf6"} stroke={INK} strokeWidth="4" />
    {[0, 1, 2].map((row) => [24, 56, 116, 148].map((x) => (
      <Shape key={`${row} ${x}`} d={`M${x} ${62 + row * 54}v-26h6v-9h12v9h6v26Z`} fill={dark ? "#35d0ff" : ["#4fc4b4", "#2f6fb5"][row % 2]!} width={3} />
    )))}
  </g>
);

/** A bath tub, and who knows what is in it. */
const Tub = () => (
  <g transform="translate(432 250)">
    <path d="M40 0q20-30 46-8q20-34 52-4q30-22 46 10" fill="#fff" stroke={INK} strokeWidth="4" />
    <Shape d="M0 0H250Q246 96 200 100H56Q8 96 0 0Z" fill="#e9eef4" shade="M190 0H254V104H150Q200 70 190 0Z" width={5} />
    <Shape d="M-10-8H260V10H-10Z" fill="#fff" width={4} /><path d="M52 100L40 122M200 100L212 122" stroke={INK} strokeWidth="13" strokeLinecap="round" />
    <path d="M232-10V-66H206V-50" fill="none" stroke={INK} strokeWidth="15" /><path d="M232-10V-66H206V-50" fill="none" stroke="#c9803f" strokeWidth="7" />
  </g>
);

/** From the back of a shed to a clinic over the stadium. */
export function Infirmary({ tier }: { tier: Tier }) {
  return (
    <svg className="scenery" viewBox="0 0 800 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <g transform="translate(0 30)">{tier === 0 ? <ShedWalls /> : tier === 2 ? <FineWalls accent="#4fc4b4" /> : tier === 3 && <TopWalls accent="#35d0ff" />}</g>
      {tier === 1 && <TiledWalls />}
      {tier === 0 && <path d="M0 0H800V34H0Z" fill="#6e4520" stroke={INK} strokeWidth="4" />}
      {tier === 2 && <path d="M0-4H800V32H0Z" fill="#eef2f6" />}
      {tier === 3 && <path d="M0-4H800V32H0Z" fill="#26305a" />}
      <path d="M0 360H800V520H0Z" fill={["#8a6a42", "#1f5f8f", "#c9b08a", "#3a4468"][tier]} />
      <path d="M0 360H800" stroke={INK} strokeWidth="4" />
      {tier < 2 ? <Chart /> : <Anatomy screen={tier === 3} />}
      {tier === 0 ? <Tub /> : tier === 1 ? <Shelf /> : <Cabinet dark={tier === 3} />}
    </svg>
  );
}
