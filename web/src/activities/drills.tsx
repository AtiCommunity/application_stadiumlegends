/** One scene for each training: where it takes place, and what the player goes through. */
import type { ReactElement } from "react";
import { Group, Ink, INK, Shape } from "../character/ink.tsx";
import { Ball } from "../icons.tsx";
import { Act, Moving, type Actor } from "./Act.tsx";
import { Backstreet, Bog, Gymnasium, Outskirts, Track } from "./places.tsx";

export interface Drill {
  Place(): ReactElement;
  Scene(props: { player: Actor }): ReactElement;
}

const BigBall = () => <Group scale={1.5}><Ball /></Group>;

const Burst = ({ color }: { color: string }) => (
  <Shape d="M0-44L12-18L40-26L24-2L46 16L16 16L10 42L-6 18L-34 32L-22 6L-46-6L-18-14Z" fill={color} width={4} />
);

/** Somebody's car, on the upper floor of the car park. Seen from the side. */
const Car = () => (
  <>
    <Shape d="M-62 0Q-66-26-44-28L-28-50H22L42-28Q64-26 62 0Z" fill="#b06be0" shade="M-66-12H66V4H-66Z" width={4} />
    <Shape d="M-32-29L-22-44H-4V-29ZM4-29V-44H18L30-29Z" fill="#cfeaff" width={3} />
    {[-34, 34].map((x) => <circle key={x} cx={x} cy="0" r="12" fill="#dfe5ee" stroke={INK} strokeWidth="7" />)}
  </>
);

/** The goal is under the car park. The ball is not. */
const shooting: Drill = {
  Place: Outskirts,
  Scene: ({ player }) => (
    <Act
      player={player}
      motion="kicking"
      behind={
        <>
          <Shape d="M286 318H302V450H286ZM500 318H516V450H500Z" fill="#94a9bf" width={4} />
          <Shape d="M262 300H560V322H262Z" fill="#b4b8c4" shade="M262 312H560V324H262Z" width={4} />
          <Moving x={382} y={290} motion="startled"><Car /></Moving>
          <path d="M320 450V350H486V450M340 350V450M364 350V450M388 350V450M412 350V450M436 350V450M460 350V450M320 376H486M320 402H486M320 428H486" fill="none" stroke="#fff" strokeWidth="2.5" />
          <path d="M314 454V344H492V454" fill="none" stroke={INK} strokeWidth="13" strokeLinejoin="round" />
          <path d="M314 452V344H492V452" fill="none" stroke="#fff" strokeWidth="6" strokeLinejoin="round" />
          <Moving x={372} y={232} motion="crash"><Burst color="#ffcf33" /></Moving>
        </>
      }
    >
      <Moving x={252} y={484} motion="shot"><BigBall /></Moving>
    </Act>
  ),
};

/** A team-mate who never complains: a bucket, a broom and the shirt of the club. */
const Mate = () => (
  <>
    <Shape d="M-40 0Q-36-16 0-16Q36-16 40 0Z" fill="#8a5a30" width={4} />
    <Shape d="M-6-12V-130H6V-12Z" fill="#d9a05c" width={4} />
    <Shape d="M-70-196H70V-180H-70Z" fill="#d9a05c" width={4} />
    <Shape d="M-30-206L30-206L66-186L56-150L38-158L42-88H-42L-38-158L-56-150L-66-186Z" fill="#3f8bff" shade="M14-208H70V-84H20Z" width={5} />
    <path d="M-14-166L-4-174V-116M8-172H24L14-150Q28-150 26-132Q20-116 6-122" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
    <Shape d="M-44-292H44L34-206H-34Z" fill="#94a9bf" shade="M12-294H48V-204H8Z" width={5} />
    <path d="M-44-292Q0-334 44-292" fill="none" stroke={INK} strokeWidth="5" />
    <circle cx="-15" cy="-260" r="6" fill={INK} /><circle cx="17" cy="-260" r="6" fill={INK} />
    <path d="M-20-238Q0-218 22-240" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
  </>
);

const passing: Drill = {
  Place: Backstreet,
  Scene: ({ player }) => (
    <Act player={player} motion="passer">
      <Moving x={384} y={505} motion="mate"><Mate /></Moving>
      <Moving x={246} y={484} motion="back-and-forth"><g className="rolling"><BigBall /></g></Moving>
    </Act>
  ),
};

/** Made of foam, on a spring. It filed a complaint: see the plaster. */
const Dummy = () => (
  <>
    <path d="M-14 0L14-10L-14-20L14-30L-14-40L10-50" fill="none" stroke={INK} strokeWidth="9" strokeLinejoin="round" />
    <path d="M-14 0L14-10L-14-20L14-30L-14-40L10-50" fill="none" stroke="#dfe5ee" strokeWidth="4" strokeLinejoin="round" />
    <Shape d="M-44-48Q-56-150-34-204Q-36-280 0-282Q36-280 34-204Q56-150 44-48Z" fill="#ff8a3d" shade="M12-290H60V-40H18Z" width={5} />
    <path d="M-26-246L-12-232M-12-246L-26-232M10-246L24-232M24-246L10-232M-14-208Q0-222 16-208" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
    <Group x={-4} y={-130} rotate={-35}>
      <Shape d="M-32-10H32V10H-32Z" fill="#f2c9a0" width={4} />
      <path d="M-8-10V10M8-10V10" stroke={INK} strokeWidth="2.5" />
    </Group>
  </>
);

const tackling: Drill = {
  Place: Bog,
  Scene: ({ player }) => (
    <Act player={player} motion="sliding">
      <Moving x={392} y={505} motion="dummy"><Dummy /></Moving>
      <Moving x={312} y={484} motion="tackled-ball"><BigBall /></Moving>
      <Moving x={286} y={505} motion="mud">
        <Shape d="M-60 6Q-66-20-44-24Q-50-54-26-44Q-16-80 2-48Q24-72 28-38Q56-42 44-16Q64-12 58 6Z" fill="#8a5a30" shade="M-60-6H60V8H-60Z" width={4} />
      </Moving>
    </Act>
  ),
};

const Tomato = () => (
  <>
    <Shape d="M-28 2Q-28-24 0-22Q28-24 28 2Q26 26 0 26Q-26 26-28 2Z" fill="#e8413a" light="M-20-6Q-16-18-4-18L-8-4Z" width={4} />
    <Shape d="M0-16L-14-10L-10-22L-20-28L-4-26L0-36L6-26L20-28L10-20L14-10Z" fill="#3f9a28" width={3} />
  </>
);

const Fish = () => (
  <>
    <Shape d="M-52 0Q-20-34 22-8L48-26V26L22 8Q-20 34-52 0Z" fill="#6fb7d9" shade="M-52 2Q-10 16 50 4V30Q-20 36-52 2Z" width={4} />
    <circle cx="-30" cy="-5" r="7" fill="#fff" stroke={INK} strokeWidth="3" /><circle cx="-31" cy="-5" r="2.5" fill={INK} />
    <Ink strokes={[[-10, -14, -2, 0, -10, 14], [6, -10, 12, 0, 6, 10]]} width={4} />
  </>
);

const Pie = () => (
  <Group rotate={-90}>
    <Shape d="M-44 0Q-46-26-20-24Q-10-44 8-28Q40-34 44 0Z" fill="#fff" shade="M6-40H50V4H14Z" width={4} />
    <Shape d="M-52 0H52L38 20H-38Z" fill="#d9a05c" width={4} />
  </Group>
);

/** Jumps over the first thing, ducks under the second. Not under the third. */
const reflexes: Drill = {
  Place: Gymnasium,
  Scene: ({ player }) => (
    <Act
      player={player}
      motion="dodging"
      worn={
        <Moving x={160} y={205} motion="splat">
          <Shape d="M-66-10Q-84-50-44-56Q-30-92 2-68Q44-88 56-48Q92-34 70 2Q84 44 42 46Q28 82-4 60Q-44 78-52 38Q-88 24-66-10Z" fill="#fff" shade="M20-90H100V90H10Q50 10 20-90Z" width={5} />
        </Moving>
      }
    >
      <Moving x={400} y={470} motion="thrown"><Tomato /></Moving>
      <Moving x={400} y={110} motion="thrown second"><Fish /></Moving>
      <Moving x={400} y={300} motion="thrown third"><Pie /></Moving>
    </Act>
  ),
};

/** Faster than it looks. Faster than you, in any case. */
const Snail = () => (
  <>
    <Shape d="M-56 0Q-50-16-20-14H40Q44-44 56-46Q72-44 68-22Q66 0 46 0Z" fill="#f2c9a0" shade="M-56-5H70V2H-56Z" width={4} />
    <path d="M54-46L48-66M64-44L70-64" stroke={INK} strokeWidth="5" strokeLinecap="round" />
    <circle cx="48" cy="-68" r="6" fill="#fff" stroke={INK} strokeWidth="3" /><circle cx="70" cy="-66" r="6" fill="#fff" stroke={INK} strokeWidth="3" />
    <Shape d="M40-44L70-40L69-31L40-35Z" fill="#e8413a" width={3} />
    <Shape d="M-36-12A34 34 0 1 1 30-12Z" fill="#b06be0" shade="M0-60H40V-8H6Z" width={4} />
    <path d="M14-18Q14-44-6-42Q-22-38-16-24Q-8-16 0-26" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
  </>
);

const stamina: Drill = {
  Place: Track,
  Scene: ({ player }) => (
    <Act player={player} motion="running">
      {["one", "two", "three"].map((drop, index) => (
        <Moving key={drop} x={[66, 250, 84][index]!} y={[150, 130, 90][index]!} motion={`sweat ${drop}`}>
          <Shape d="M0-16Q12 2 8 10Q0 20-8 10Q-12 2 0-16Z" fill="#8ecbff" width={3} />
        </Moving>
      ))}
      <Moving x={352} y={515} motion="overtaking"><g className="crawling"><Snail /></g></Moving>
    </Act>
  ),
};

const DRILLS: Partial<Record<string, Drill>> = { shooting, passing, tackling, reflexes, stamina };

/** A skill without a scene of its own borrows one. */
export const drillOf = (skill: string): Drill => DRILLS[skill] ?? shooting;
