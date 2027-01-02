/** One picture for each training, where it is chosen: the player held at the best moment, with what they train with. Nothing moves. */
import type { ReactElement, ReactNode } from "react";
import { Mole as Scarfed } from "../Backdrop.tsx";
import { Group, INK, Shape } from "../character/ink.tsx";
import { Ball } from "../icons.tsx";
import type { Tier } from "../tiers.ts";
import { Still, type Actor } from "./Act.tsx";
import { BigBall, Burst, Cone, Dummy, Fish, Mate, Pie, Snail, Sweat, Tomato } from "./drills.tsx";
import { Cage, Cart, Hanger, Mannequin, Missile, Pacer, Pole, Rebounder, Splash, Spray, TackleBag, Target } from "./equipment.tsx";
import { Pigeon, Puff } from "./props.tsx";

type Picture = (props: { player: Actor; tier: Tier }) => ReactElement;

const At = ({ x, y, scale = 1, rotate = 0, children }: { x: number; y: number; scale?: number; rotate?: number; children: ReactNode }) => (
  <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>{children}</g>
);

/** What just went by, or just stopped: white lines with an edge. */
const Lines = ({ d }: { d: string }) => (
  <>
    <path d={d} fill="none" stroke={INK} strokeWidth="10" strokeLinecap="round" />
    <path d={d} fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
  </>
);

/** Watches the trainings, until they become serious. */
const Mole = ({ x, tier }: { x: number; tier: Tier }) => tier < 2 && <At x={x} y={478} scale={0.42}><Scarfed /></At>;

const Shadow = ({ x = 160, width = 90 }: { x?: number; width?: number }) => <ellipse cx={x} cy="506" rx={width} ry="11" fill={INK} opacity=".3" />;

const Marker = ({ tier }: { tier: Tier }) => (tier === 0 ? <Cone smug /> : <Pole tier={tier} />);

/** Caught, against all expectations. Above all those of the goalkeeper. */
const longShots: Picture = ({ player, tier }) => (
  <Still
    player={player}
    face={{ eyes: 4, mouth: 1 }}
    lean={-5}
    pose={{ arms: [40, 40], elbows: [-88, -88], legs: [16, 24], mitts: "#ffcf33", hugged: <Group y={78} scale={4}><Ball /></Group> }}
    behind={<><Shadow /><At x={-44} y={500}><Marker tier={tier} /></At><Mole x={330} tier={tier} /></>}
  >
    <Lines d="M22 346Q10 380 24 414M-4 356Q-14 382-4 406M262 340Q280 374 268 408M288 348Q302 374 294 400" />
    <At x={24} y={92} scale={1.2} rotate={-60}><Sweat /></At><At x={270} y={60} scale={1.2} rotate={40}><Sweat /></At>
  </Still>
);

/** The same ball, without the time to see it. */
const closeShots: Picture = ({ player, tier }) => (
  <Still
    player={player}
    face={{ eyes: 4, mouth: 3 }}
    lean={-9}
    pose={{ arms: [84, 84], elbows: [14, 14], legs: [30, 14], mitts: "#ffcf33" }}
    behind={<><Shadow /><At x={336} y={500}><Marker tier={tier} /></At><At x={392} y={512}><Marker tier={tier} /></At></>}
  >
    <At x={150} y={392} scale={1.25}><Burst color="#ff8a3d" /></At>
    <g transform="translate(158 392) scale(1.45 1.9)"><BigBall /></g>
    <Lines d="M232 380L318 352M236 402L330 398M228 424L312 440" />
  </Still>
);

/** Far away. It matters little where. */
const clearances: Picture = ({ player, tier }) => (
  <Still
    player={player}
    face={{ eyes: 3, mouth: 4 }}
    lean={-12}
    pose={{ arms: [72, 40], elbows: [10, 30], legs: [4, 74], mitts: "#ffcf33" }}
    behind={
      <>
        <Shadow />
        {tier > 0 && <At x={366} y={500} scale={0.8}><Cage tier={tier as 1 | 2 | 3} /></At>}
        <Mole x={-40} tier={tier} />
      </>
    }
  >
    <Lines d="M262 424L286 372M288 436L318 380M240 410L258 364" />
    <At x={316} y={318} scale={1.5}><BigBall /></At>
    {tier === 0 && <At x={356} y={508} scale={1.1}><Pigeon /></At>}
  </Still>
);

/** One caught, one dodged, one on its way. */
const reflexes: Picture = ({ player, tier }) => (
  <Still
    player={player}
    face={{ eyes: 4, mouth: 1 }}
    lean={-7}
    pose={{ arms: [96, 74], elbows: [26, 34], legs: [52, 6], mitts: "#ffcf33" }}
    behind={<><Shadow x={170} /><At x={-52} y={130} rotate={-20}>{tier === 0 ? <Fish /> : <Missile tier={tier} />}</At></>}
  >
    <Lines d="M-20 92L24 76M-10 120L26 112" />
    <At x={286} y={352}>{tier === 0 ? <Tomato /> : <Missile tier={tier} />}</At>
    <At x={356} y={218}>{tier < 2 ? <Pie /> : <Missile tier={tier as 2 | 3} third />}</At>
    <Lines d="M400 196L434 188M404 222H440M400 246L434 254" />
    {tier < 2 && <At x={150} y={404} scale={0.55}><Splash /></At>}
  </Still>
);

const stamina: Picture = ({ player, tier }) => (
  <Still
    player={player}
    face={{ eyes: 2, mouth: 4 }}
    lean={4}
    up={12}
    pose={{ arms: [34, 24], elbows: [-104, 62], legs: [44, 20] }}
    behind={<><Shadow /><At x={326} y={500} scale={1.1}>{tier === 0 ? <Snail /> : <Pacer tier={tier} />}</At></>}
  >
    <At x={28} y={70} scale={1.3} rotate={-50}><Sweat /></At><At x={16} y={118} scale={1.1} rotate={-70}><Sweat /></At><At x={300} y={82} scale={1.3} rotate={50}><Sweat /></At>
    <At x={44} y={492} scale={0.9}><Puff /></At><At x={2} y={480} scale={0.6}><Puff /></At>
  </Still>
);

const sprint: Picture = ({ player, tier }) => (
  <Still
    player={player}
    face={{ eyes: 3, mouth: 1 }}
    lean={15}
    up={16}
    pose={{ arms: [66, 30], elbows: [-60, 84], legs: [70, 46] }}
    behind={<><Shadow width={120} />{tier > 0 && <At x={372} y={496} scale={0.8}><Cart tier={tier as 1 | 2 | 3} /></At>}</>}
  >
    <Lines d="M-96 300H-20M-116 350H-6M-90 400H4" />
    <At x={50} y={496} scale={1.5}><Puff color="#dfe5ee" /></At><At x={-2} y={480} scale={1.1}><Puff color="#dfe5ee" /></At><At x={-44} y={494} scale={0.8}><Puff color="#dfe5ee" /></At>
    {tier === 0 && <At x={330} y={506} scale={1.1}><Pigeon /></At>}
  </Still>
);

const shooting: Picture = ({ player, tier }) => (
  <Still
    player={player}
    face={{ eyes: 3, mouth: 1 }}
    lean={-10}
    pose={{ arms: [80, 52], elbows: [8, 12], legs: [4, 62] }}
    behind={
      <>
        <Shadow />
        {tier > 0 && <At x={384} y={300}><Target tier={tier as 1 | 2 | 3} /></At>}
        <Mole x={-40} tier={tier} />
        {tier === 0 && <At x={392} y={500}><Cone /></At>}
      </>
    }
  >
    <Lines d="M256 452L288 428M268 470L304 446M244 432L272 410" />
    <At x={330} y={402} scale={1.5}><BigBall /></At>
  </Still>
);

const passing: Picture = ({ player, tier }) => (
  <Still
    player={player}
    face={{ eyes: 1, mouth: 2 }}
    lean={-3}
    pose={{ arms: [30, 88], elbows: [-92, 4], legs: [4, 38] }}
    behind={<><Shadow /><At x={376} y={500} scale={0.92}>{tier === 0 ? <Mate /> : tier < 2 ? <Mannequin tier={tier as 1} /> : <Rebounder tier={tier as 2 | 3} />}</At></>}
  >
    <Lines d="M222 462H252M218 484H256" />
    <At x={290} y={480} scale={1.3}><BigBall /></At>
  </Still>
);

const dribbling: Picture = ({ player, tier }) => (
  <Still
    player={player}
    face={{ eyes: 0, mouth: 4 }}
    lean={9}
    pose={{ arms: [88, 70], elbows: [20, 30], legs: [34, 20] }}
    behind={[-70, 30, 300, 392].map((x, index) => <At key={x} x={x} y={index % 2 ? 480 : 496}><Marker tier={tier} /></At>)}
  >
    <Lines d="M150 502Q120 516 84 502" />
    <At x={232} y={482} scale={1.3}><BigBall /></At>
    <At x={340} y={514}><Marker tier={tier} /></At>
  </Still>
);

/** The ball first. Then the rest. */
const tackling: Picture = ({ player, tier }) => (
  <Still
    player={player}
    face={{ eyes: 3, mouth: 1 }}
    lean={-20}
    x={42}
    pose={{ arms: [60, 84], elbows: [-10, 30], legs: [10, 66] }}
    behind={<><Shadow x={200} width={130} /><At x={376} y={504} rotate={24} scale={0.85}>{tier === 0 ? <Dummy /> : <TackleBag tier={tier} />}</At></>}
  >
    <At x={270} y={508} scale={1.1}>{tier === 0 ? <Shape d="M-60 6Q-66-20-44-24Q-50-54-26-44Q-16-80 2-48Q24-72 28-38Q56-42 44-16Q64-12 58 6Z" fill="#8a5a30" shade="M-60-6H60V8H-60Z" width={4} /> : <Spray tier={tier} />}</At>
    <At x={318} y={444} scale={1.3}><BigBall /></At>
  </Still>
);

/** It was for the other one. Too bad for the other one. */
const interceptions: Picture = ({ player, tier }) => (
  <Still
    player={player}
    face={{ eyes: 0, mouth: 1 }}
    pose={{ arms: [52, 52], elbows: [-84, -84], legs: [4, 30] }}
    behind={<><At x={-44} y={496} scale={0.92}>{tier === 0 ? <Mate /> : <Mannequin tier={tier} />}</At><Shadow /><Mole x={346} tier={tier} /></>}
  >
    <At x={214} y={492} scale={1.3}><BigBall /></At>
  </Still>
);

/** The head goes up. The idea was not its own. */
const heading: Picture = ({ player, tier }) => (
  <Still
    player={player}
    face={{ eyes: 4, mouth: 0 }}
    lean={-8}
    up={34}
    pose={{ arms: [74, 74], elbows: [-50, -50], legs: [36, 36] }}
    behind={<><Shadow width={70} /><At x={18} y={-250}>{tier === 0 ? <><path d="M0 0V320" stroke={INK} strokeWidth="8" /><path d="M0 0V320" stroke="#f2e6c8" strokeWidth="3" /></> : <Hanger tier={tier} />}</At><Mole x={330} tier={tier} /></>}
  >
    <At x={52} y={98} scale={0.9}><Burst color="#ffcf33" /></At>
    <At x={18} y={92} scale={1.5}><BigBall /></At>
    <Lines d="M92 486V508M160 490V514M228 486V508" />
  </Still>
);

const STILLS: Partial<Record<string, Picture>> = {
  shooting, passing, tackling, reflexes, stamina, dribbling, interceptions, heading, sprint, clearances, long_shots: longShots, close_shots: closeShots,
};

/** As for the scenes: a skill without a picture borrows one. */
export const stillOf = (skill: string): Picture => STILLS[skill] ?? shooting;
