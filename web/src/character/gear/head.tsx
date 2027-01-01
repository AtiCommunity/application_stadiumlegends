import type { FC } from "react";
import { INK, Ink, Shape } from "../ink.tsx";
import { Bands, Line, Star } from "./prints.tsx";

const SHADE = "M30 -220C70 -150 60 -110 50 -60L130 -60L130 -220Z";

const PaperHat = () => (
  <>
    <Shape d="M-96 -82L0 -196L96 -82C40 -96 -40 -96 -96 -82Z" fill="#f4f0e2" shade={SHADE}>
      <Line d="M-30 -140L30 -140M-44 -126L-6 -126M6 -126L44 -126M-50 -114L-6 -114M6 -114L54 -114" width={3.4} color="#8c8778" />
      <path d="M-20 -166h40v16h-40Z" fill="#8c8778" />
    </Shape>
    <Shape d="M-102 -76L-90 -102C-40 -116 40 -116 90 -102L102 -76C50 -90 -50 -90 -102 -76Z" fill="#fff" width={4.4}>
      <Line d="M-76 -94C-30 -104 30 -104 76 -94" width={3} color="#a39e90" />
    </Shape>
  </>
);

const BobbleHat = () => (
  <>
    <circle cy="-178" r="22" fill="#fff" stroke={INK} strokeWidth="5" />
    <Ink strokes={[[-10, -186, -4, -180, -8, -172], [4, -190, 6, -182, 2, -176], [10, -176, 6, -170, 10, -166]]} />
    <Shape d="M-88 -84C-96 -134 -60 -166 0 -166C60 -166 96 -134 88 -84Z" fill="#e5304a" shade={SHADE}>
      <Bands from={-146} step={28} count={3} height={12} fill="#ffcf33" />
    </Shape>
    <Shape d="M-94 -96C-40 -112 40 -112 94 -96L92 -68C40 -84 -40 -84 -92 -68Z" fill="#3f7fd8" width={4.6} />
    <Ink width={3.4} strokes={[[-70, -98, -72, -88, -70, -78], [-40, -104, -42, -94, -40, -84], [-10, -106, -12, -96, -10, -86], [20, -106, 18, -96, 20, -86], [50, -102, 50, -92, 50, -82]]} />
  </>
);

const PropellerCap = () => (
  <>
    <Shape d="M-84 -82C-88 -136 -50 -158 0 -158C50 -158 88 -136 84 -82C40 -96 -40 -96 -84 -82Z" fill="#ffcf33" shade={SHADE}>
      <path d="M-90 -70C-80 -130 -40 -156 0 -158C-24 -140 -32 -110 -30 -70Z" fill="#3f7fd8" />
      <path d="M90 -70C80 -130 40 -156 0 -158C24 -140 32 -110 30 -70Z" fill="#e5304a" />
    </Shape>
    <Shape d="M-88 -88C-50 -106 50 -106 88 -88C104 -72 60 -66 0 -72C-60 -66 -104 -72 -88 -88Z" fill="#3fae5a" width={4.6} />
    <Line d="M0 -158L0 -180" width={8} />
    <Shape d="M0 -182C-20 -204 -66 -196 -70 -184C-60 -174 -20 -174 0 -182Z" fill="#ff8a3a" width={4} />
    <Shape d="M0 -182C20 -160 66 -168 70 -180C60 -190 20 -190 0 -182Z" fill="#26b8a6" width={4} />
    <circle cy="-182" r="6" fill="#fff" stroke={INK} strokeWidth="4" />
  </>
);

const Colander = () => (
  <>
    <Shape d="M-88 -84C-92 -144 -54 -172 0 -172C54 -172 92 -144 88 -84Z" fill="#b9c4d2" shade={SHADE} light="M-66 -106C-64 -136 -44 -152 -22 -156C-40 -144 -50 -126 -52 -104Z">
      {[[-148, 3], [-130, 5], [-112, 6]].map(([y, count]) => Array.from({ length: count! }, (_, index) =>
        <circle key={`${y} ${index}`} cx={(index - (count! - 1) / 2) * 24} cy={y} r="5" fill={INK} />))}
    </Shape>
    <Shape d="M-102 -92C-40 -104 40 -104 102 -92L102 -80C40 -92 -40 -92 -102 -80Z" fill="#dfe6ee" width={4.4} />
    <Line d="M-96 -92C-124 -104 -124 -70 -96 -80M96 -92C124 -104 124 -70 96 -80" width={6} />
    <Line d="M30 -128C50 -120 40 -100 58 -92C70 -86 64 -70 74 -60" width={7} /><Line d="M30 -128C50 -120 40 -100 58 -92C70 -86 64 -70 74 -60" width={3} color="#ffe9a8" />
  </>
);

const TrafficCone = () => (
  <>
    <Shape d="M-54 -92L-12 -204C-8 -210 8 -210 12 -204L54 -92Z" fill="#ff6a1a" shade={SHADE}>
      <Bands from={-172} step={42} count={2} height={18} fill="#fff" />
    </Shape>
    <Shape d="M-96 -96L96 -96L104 -76L-104 -76Z" fill="#ff6a1a" width={4.6} />
    <Ink width={3.4} strokes={[[-40, -110, -30, -104, -24, -112]]} />
  </>
);

const Plunger = () => (
  <>
    <Line d="M0 -130L10 -206" width={16} /><Line d="M0 -130L10 -206" width={7} color="#d9a05c" />
    <Shape d="M-58 -90C-60 -122 -28 -126 -18 -146C-14 -152 16 -152 20 -146C28 -126 60 -122 58 -90C30 -80 -30 -80 -58 -90Z" fill="#c93a2c" shade={SHADE} light="M-42 -98C-42 -112 -24 -118 -16 -128C-20 -114 -30 -106 -32 -96Z" />
    <Ink strokes={[[-54, -96, 0, -84, 54, -96]]} />
    <Line d="M-76 -70C-70 -62 -72 -56 -76 -52C-82 -56 -82 -62 -76 -70Z" width={3} color="#79c8f0" />
  </>
);

const HornedHelmet = () => (
  <>
    <Shape d="M-78 -104C-110 -100 -118 -140 -104 -176C-98 -146 -84 -136 -66 -136Z" fill="#fff3d6" shade="M-90 -100L-60 -100L-60 -130L-96 -126Z" />
    <Shape d="M78 -104C110 -100 118 -140 104 -176C98 -146 84 -136 66 -136Z" fill="#fff3d6" shade="M90 -100L120 -100L120 -190L100 -170Z" />
    <Shape d="M-86 -82C-90 -136 -52 -166 0 -166C52 -166 90 -136 86 -82Z" fill="#8f9bb0" shade={SHADE} light="M-64 -104C-62 -130 -44 -146 -24 -150C-40 -138 -48 -122 -50 -102Z" />
    <Shape d="M-12 -168L12 -168L12 -92L-12 -92Z" fill="#d6a23a" width={4} />
    <Shape d="M-94 -100C-40 -114 40 -114 94 -100L92 -76C40 -90 -40 -90 -92 -76Z" fill="#d6a23a" width={4.6} />
    {[-70, -36, 0, 36, 70].map((x) => <circle key={x} cx={x} cy={-96 + Math.abs(x) / 9} r="5" fill="#fff3d6" stroke={INK} strokeWidth="3" />)}
  </>
);

const WireHalo = () => (
  <>
    <Line d="M-30 -112C-50 -140 -46 -160 -40 -178M-30 -112l8 6" width={5} color="#8f9bb0" />
    <ellipse cy="-182" rx="66" ry="17" fill="none" stroke={INK} strokeWidth="19" />
    <ellipse cy="-182" rx="66" ry="17" fill="none" stroke="#ffd23f" strokeWidth="10" />
    <path d="M-62 -186C-50 -198 -20 -200 0 -199" fill="none" stroke="#fff8d0" strokeWidth="4" strokeLinecap="round" />
    <g transform="translate(74 -200)"><Star fill="#fff6a8" /></g><g transform="translate(-82 -164) scale(.8)"><Star fill="#fff6a8" /></g>
    <Shape d="M-46 -124L-16 -118L-18 -106L-48 -112Z" fill="#e6d6a8" width={3} />
  </>
);

export const HATS: Record<string, FC> = {
  "paper-hat": PaperHat,
  "bobble-hat": BobbleHat,
  "propeller-cap": PropellerCap,
  "colander": Colander,
  "traffic-cone": TrafficCone,
  "plunger": Plunger,
  "horned-helmet": HornedHelmet,
  "wire-halo": WireHalo,
};
