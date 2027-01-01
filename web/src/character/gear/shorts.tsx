import type { FC, ReactNode } from "react";
import { INK, Ink, Shape } from "../ink.tsx";
import { Bands, Bars, Flower, Heart, Line, Scatter } from "./prints.tsx";

const CUT = "M-62 138C-30 150 30 150 62 138L72 206C50 216 26 214 10 208L0 180L-10 208C-26 214 -50 216 -72 206Z";
const SHADE = "M36 130C40 170 26 190 30 220L90 220L90 130Z M-10 210L0 178L-4 160L-22 212Z";
const FOLDS = [[0, 180, -3, 164, 0, 150], [-40, 150, -38, 164, -46, 176], [40, 150, 38, 164, 46, 176]] as const;

function Cut({ fill, d = CUT, children, over }: { fill: string; d?: string; children?: ReactNode; over?: ReactNode }) {
  return (
    <>
      <Shape d={d} fill={fill} shade={SHADE}>{children}</Shape>
      {over ?? <Ink strokes={FOLDS} />}
    </>
  );
}

const CurtainShorts = () => (
  <Cut
    fill="#d8c07a"
    over={(
      <>
        <Line d="M-66 146L66 146" width={6} color="#8a5a2b" />
        {[-52, -26, 0, 26, 52].map((x) => <circle key={x} cx={x} cy="147" r="6" fill="none" stroke="#f4c531" strokeWidth="4" />)}
        <Ink strokes={FOLDS} />
      </>
    )}
  >
    <Scatter at={[[-50, 166], [-24, 184], [-58, 196], [26, 170], [52, 184], [30, 202], [-30, 208], [4, 162]]}><g transform="scale(1.2)"><Flower petals="#b9543c" heart="#3f7a4a" /></g></Scatter>
  </Cut>
);

const CardboardShorts = () => (
  <Cut
    fill="#c8935a"
    d="M-66 138L66 138L76 210L8 210L0 182L-8 210L-76 210Z"
    over={(
      <>
        <Shape d="M-70 152L-20 146L-19 158L-69 164Z" fill="#e6d6a8" width={2.6} />
        <Line d="M44 196L44 170M36 178L44 169L52 178M60 196L60 172M53 180L60 171L67 180M38 202L68 202" width={4} />
        <Line d="M0 182L0 142" width={3.4} />
      </>
    )}
  >
    <Bars from={-70} step={12} count={13} width={2} fill="#a87442" />
  </Cut>
);

const ChewedJeans = () => (
  <Cut
    fill="#4a78b8"
    d="M-62 138C-30 150 30 150 62 138L72 200L64 210L58 202L50 214L42 204L34 215L26 205L18 213L10 204L0 180L-10 204L-18 214L-26 204L-34 212L-42 204L-52 215L-58 203L-66 210L-72 200Z"
    over={(
      <>
        <Line d="M-56 158C-46 166 -34 164 -28 152M56 158C46 166 34 164 28 152M-60 150C-30 160 30 160 60 150" width={2.6} color="#f0b84a" />
        <Shape d="M-52 178L-34 174L-32 190L-50 194Z" fill="#e5534a" width={3} />
        <circle cy="150" r="5" fill="#f0b84a" stroke={INK} strokeWidth="3" />
        <Ink strokes={[[0, 180, -3, 168, 0, 158]]} />
      </>
    )}
  />
);

const HeartBoxers = () => (
  <Cut
    fill="#fff"
    over={<><Shape d="M-63 138C-30 150 30 150 63 138L65 150C30 162 -30 162 -65 150Z" fill="#ff9ab8" width={3.6} /><Ink strokes={[[0, 180, -3, 170, 0, 160]]} /></>}
  >
    <Scatter at={[[-48, 172], [-24, 186], [-54, 200], [24, 176], [50, 180], [32, 202], [-30, 206], [62, 204], [0, 170]]}><Heart /></Scatter>
  </Cut>
);

const PicnicKilt = () => (
  <Cut
    fill="#d8323c"
    d="M-62 138C-30 150 30 150 62 138L84 212C40 226 -40 226 -84 212Z"
    over={(
      <>
        <Line d="M-44 152L-54 216M-18 154L-22 220M14 154L18 220M42 152L52 216" width={3.4} />
        <Shape d="M-14 164C-14 156 14 156 14 164L16 186C8 196 -8 196 -16 186Z" fill="#b8864a" width={3.6} />
        <Line d="M-8 188L-8 202M0 190L0 205M8 188L8 202" width={3.4} color="#6b4320" />
      </>
    )}
  >
    <Bars from={-90} step={22} count={9} width={10} fill="#fff" />
    <Bands from={146} step={22} count={4} height={10} fill="#fff" />
    <g opacity=".55"><Bars from={-90} step={22} count={9} width={10} fill="#d8323c" /></g>
  </Cut>
);

const Tutu = () => (
  <>
    <Shape d="M-60 148C-84 158 -94 176 -92 192C-80 186 -76 204 -62 198C-54 212 -42 198 -32 206C-22 214 -12 200 0 208C12 200 22 214 32 206C42 198 54 212 62 198C76 204 80 186 92 192C94 176 84 158 60 148Z" fill="#ff8cc6" shade="M30 140C50 170 44 200 50 220L110 220L110 140Z" />
    <Shape d="M-58 144C-74 152 -80 164 -78 176C-64 172 -54 186 -40 178C-28 190 -14 176 0 186C14 176 28 190 40 178C54 186 64 172 78 176C80 164 74 152 58 144Z" fill="#ffc2e2" width={4} />
    <Shape d="M-62 136C-30 148 30 148 62 136L63 148C30 160 -30 160 -63 148Z" fill="#d84f9a" width={3.6} />
    <Ink width={3} strokes={[[-50, 160, -54, 168, -58, 172], [-20, 162, -20, 172, -22, 178], [20, 162, 20, 172, 22, 178], [50, 160, 54, 168, 58, 172]]} />
  </>
);

const RoyalBreeches = () => (
  <Cut
    fill="#6a2f8f"
    d="M-60 138C-30 150 30 150 60 138C92 156 94 196 62 212C42 218 20 212 8 200L0 180L-8 200C-20 212 -42 218 -62 212C-94 196 -92 156 -60 138Z"
    over={(
      <>
        <Shape d="M-66 206C-50 214 -30 214 -16 206L-16 216C-30 222 -52 222 -66 216Z" fill="#ffd23f" width={3.4} />
        <Shape d="M66 206C50 214 30 214 16 206L16 216C30 222 52 222 66 216Z" fill="#ffd23f" width={3.4} />
        <Line d="M0 180L0 148" width={3.4} />
      </>
    )}
  >
    <path d="M-74 150C-88 170 -84 200 -70 212L-60 212C-72 196 -74 170 -62 146ZM-46 148C-54 170 -52 196 -44 214L-34 214C-42 196 -42 170 -34 148ZM74 150C88 170 84 200 70 212L60 212C72 196 74 170 62 146ZM46 148C54 170 52 196 44 214L34 214C42 196 42 170 34 148Z" fill="#ffd23f" />
  </Cut>
);

const TILES = ["#f6f8ff", "#a8b6d8", "#7f8fc0", "#ffd6f2", "#bff4ff", "#8b9bd0", "#fff3b0"];

const DiscoShorts = () => (
  <Cut
    fill="#8b9bd0"
    over={<><Ink strokes={FOLDS} /><Line d="M-44 158l0 16M-52 166l16 0M50 184l0 14M43 191l14 0" width={4} color="#fff" /></>}
  >
    {Array.from({ length: 84 }, (_, index) => (
      <path
        key={index}
        d={`M${-82 + (index % 14) * 12} ${138 + Math.floor(index / 14) * 13}h11v12h-11Z`}
        fill={TILES[(index * 5 + Math.floor(index / 14) * 3) % TILES.length]}
      />
    ))}
  </Cut>
);

export const SHORTS: Record<string, FC> = {
  "curtain-shorts": CurtainShorts,
  "cardboard-shorts": CardboardShorts,
  "chewed-jeans": ChewedJeans,
  "heart-boxers": HeartBoxers,
  "picnic-kilt": PicnicKilt,
  "tutu": Tutu,
  "royal-breeches": RoyalBreeches,
  "disco-shorts": DiscoShorts,
};
