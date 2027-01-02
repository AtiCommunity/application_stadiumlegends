/** One scene for each training: where it takes place, and what the player goes through. */
import { Group, Ink, INK, Shape } from "../character/ink.tsx";
import { Ball } from "../icons.tsx";
import { Puff } from "./props.tsx";
import { ChangingRoom } from "./rooms.tsx";
import { Act, Coach, Moving, type Staging } from "./Act.tsx";
import { Cage, Cart, Hanger, Mannequin, Missile, Pacer, Pole, Rebounder, Splash, Spray, TackleBag, TallGoal, Target } from "./equipment.tsx";
import { Ground, hallAfter, Lane, pitchAfter, Stands } from "./grounds.tsx";
import { Avenue, Backstreet, Bog, Gymnasium, Outskirts } from "./places.tsx";

export const BigBall = () => <Group scale={1.5}><Ball /></Group>;

export const Burst = ({ color }: { color: string }) => (
  <Shape d="M0-44L12-18L40-26L24-2L46 16L16 16L10 42L-6 18L-34 32L-22 6L-46-6L-18-14Z" fill={color} width={4} />
);

/** Somebody's car, on the upper floor of the car park. Seen from the side. */
export const Car = () => (
  <>
    <Shape d="M-62 0Q-66-26-44-28L-28-50H22L42-28Q64-26 62 0Z" fill="#b06be0" shade="M-66-12H66V4H-66Z" width={4} />
    <Shape d="M-32-29L-22-44H-4V-29ZM4-29V-44H18L30-29Z" fill="#cfeaff" width={3} />
    {[-34, 34].map((x) => <circle key={x} cx={x} cy="0" r="12" fill="#dfe5ee" stroke={INK} strokeWidth="7" />)}
  </>
);

/** The goal is under the car park. The ball is not. */
const shooting: Staging = {
  Place: pitchAfter(Outskirts, "day"),
  Scene: ({ player, tier }) => (
    <Act
      player={player}
      motion="kicking"
      behind={
        <>
          {tier === 0
            ? (
              <>
                <Shape d="M286 318H302V450H286ZM500 318H516V450H500Z" fill="#94a9bf" width={4} />
                <Shape d="M262 300H560V322H262Z" fill="#b4b8c4" shade="M262 312H560V324H262Z" width={4} />
                <Moving x={382} y={290} motion="startled"><Car /></Moving>
                <path d="M320 450V350H486V450M340 350V450M364 350V450M388 350V450M412 350V450M436 350V450M460 350V450M320 376H486M320 402H486M320 428H486" fill="none" stroke="#fff" strokeWidth="2.5" />
                <path d="M314 454V344H492V454" fill="none" stroke={INK} strokeWidth="13" strokeLinejoin="round" />
                <path d="M314 452V344H492V452" fill="none" stroke="#fff" strokeWidth="6" strokeLinejoin="round" />
              </>
            )
            : <><g transform="translate(382 204)"><TallGoal tier={tier} /></g><Moving x={374} y={248} motion="startled"><Target tier={tier} /></Moving></>}
          <Moving x={372} y={232} motion="crash"><Burst color="#ffcf33" /></Moving>
        </>
      }
    >
      <Moving x={252} y={484} motion={tier === 0 ? "shot" : "shot on-target"}><BigBall /></Moving>
    </Act>
  ),
};

/** The coach shows where the ball should go. Not there. */
const passing: Staging = {
  Place: pitchAfter(Backstreet, "dusk"),
  Scene: ({ player, tier }) => (
    <Act player={player} motion="passer" behind={<Moving x={362} y={505} motion="">{tier < 2 ? <Coach tier={tier} motion="coached" /> : <Rebounder tier={tier as 2 | 3} />}</Moving>}>
      <Moving x={252} y={484} motion="in-the-face"><BigBall /></Moving>
      <Moving x={336} y={222} motion="ouch"><Burst color="#ffcf33" /></Moving>
    </Act>
  ),
};

/** Made of foam, on a spring. It filed a complaint: see the plaster. */
export const Dummy = () => (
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

const tackling: Staging = {
  Place: pitchAfter(Bog, "rain"),
  Scene: ({ player, tier }) => (
    <Act player={player} motion="sliding">
      <Moving x={392} y={505} motion="dummy">{tier === 0 ? <Dummy /> : <TackleBag tier={tier} />}</Moving>
      <Moving x={312} y={484} motion="tackled-ball"><BigBall /></Moving>
      <Moving x={286} y={505} motion="mud">
        {tier === 0 ? <Shape d="M-60 6Q-66-20-44-24Q-50-54-26-44Q-16-80 2-48Q24-72 28-38Q56-42 44-16Q64-12 58 6Z" fill="#8a5a30" shade="M-60-6H60V8H-60Z" width={4} /> : <Spray tier={tier} />}
      </Moving>
    </Act>
  ),
};

export const Tomato = () => (
  <>
    <Shape d="M-28 2Q-28-24 0-22Q28-24 28 2Q26 26 0 26Q-26 26-28 2Z" fill="#e8413a" light="M-20-6Q-16-18-4-18L-8-4Z" width={4} />
    <Shape d="M0-16L-14-10L-10-22L-20-28L-4-26L0-36L6-26L20-28L10-20L14-10Z" fill="#3f9a28" width={3} />
  </>
);

export const Fish = () => (
  <>
    <Shape d="M-52 0Q-20-34 22-8L48-26V26L22 8Q-20 34-52 0Z" fill="#6fb7d9" shade="M-52 2Q-10 16 50 4V30Q-20 36-52 2Z" width={4} />
    <circle cx="-30" cy="-5" r="7" fill="#fff" stroke={INK} strokeWidth="3" /><circle cx="-31" cy="-5" r="2.5" fill={INK} />
    <Ink strokes={[[-10, -14, -2, 0, -10, 14], [6, -10, 12, 0, 6, 10]]} width={4} />
  </>
);

export const Pie = () => (
  <Group rotate={-90}>
    <Shape d="M-44 0Q-46-26-20-24Q-10-44 8-28Q40-34 44 0Z" fill="#fff" shade="M6-40H50V4H14Z" width={4} />
    <Shape d="M-52 0H52L38 20H-38Z" fill="#d9a05c" width={4} />
  </Group>
);

/** Jumps over the first thing, ducks under the second. Not under the third. */
const reflexes: Staging = {
  Place: hallAfter(Gymnasium),
  Scene: ({ player, tier }) => (
    <Act
      player={player}
      motion="dodging"
      worn={
        <Moving x={160} y={205} motion="splat">
          {tier < 2 ? <Shape d="M-66-10Q-84-50-44-56Q-30-92 2-68Q44-88 56-48Q92-34 70 2Q84 44 42 46Q28 82-4 60Q-44 78-52 38Q-88 24-66-10Z" fill="#fff" shade="M20-90H100V90H10Q50 10 20-90Z" width={5} /> : <Splash />}
        </Moving>
      }
    >
      <Moving x={400} y={470} motion="thrown">{tier === 0 ? <Tomato /> : <Missile tier={tier} />}</Moving>
      <Moving x={400} y={110} motion="thrown second">{tier === 0 ? <Fish /> : <Missile tier={tier} />}</Moving>
      <Moving x={400} y={300} motion="thrown third">{tier < 2 ? <Pie /> : <Missile tier={tier as 2 | 3} third />}</Moving>
    </Act>
  ),
};

/** Faster than it looks. Faster than you, in any case. */
export const Snail = () => (
  <>
    <Shape d="M-56 0Q-50-16-20-14H40Q44-44 56-46Q72-44 68-22Q66 0 46 0Z" fill="#f2c9a0" shade="M-56-5H70V2H-56Z" width={4} />
    <path d="M54-46L48-66M64-44L70-64" stroke={INK} strokeWidth="5" strokeLinecap="round" />
    <circle cx="48" cy="-68" r="6" fill="#fff" stroke={INK} strokeWidth="3" /><circle cx="70" cy="-66" r="6" fill="#fff" stroke={INK} strokeWidth="3" />
    <Shape d="M40-44L70-40L69-31L40-35Z" fill="#e8413a" width={3} />
    <Shape d="M-36-12A34 34 0 1 1 30-12Z" fill="#b06be0" shade="M0-60H40V-8H6Z" width={4} />
    <path d="M14-18Q14-44-6-42Q-22-38-16-24Q-8-16 0-26" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
  </>
);

const stamina: Staging = {
  Place: Lane,
  Scene: ({ player, tier }) => (
    <Act player={player} motion="running">
      {["one", "two", "three"].map((drop, index) => (
        <Moving key={drop} x={[66, 250, 84][index]!} y={[150, 130, 90][index]!} motion={`sweat ${drop}`}>
          <Shape d="M0-16Q12 2 8 10Q0 20-8 10Q-12 2 0-16Z" fill="#8ecbff" width={3} />
        </Moving>
      ))}
      <Moving x={352} y={515} motion="overtaking">{tier === 0 ? <g className="crawling"><Snail /></g> : <Pacer tier={tier} />}</Moving>
    </Act>
  ),
};

export const Sweat = () => <Shape d="M0-16Q12 2 8 10Q0 20-8 10Q-12 2 0-16Z" fill="#8ecbff" width={3} />;

/** It comes from so far that there is time to think about it. */
const longShots: Staging = {
  Place: ({ tier }) => <Ground tier={tier} mood={tier === 0 ? "day" : "night"} goal />,
  Scene: ({ player, tier }) => (
    <Act player={player} motion="waiting" behind={<Moving x={330} y={440} motion="from-afar"><BigBall /></Moving>}>
      <Moving x={66} y={150} motion="sweat"><Sweat /></Moving>
      <Moving x={252} y={130} motion="sweat two"><Sweat /></Moving>
      <Moving x={160} y={396} motion="caught"><Group scale={1.5}><BigBall /></Group></Moving>
    </Act>
  ),
};

/** There is not much room in there. That is the point. */
const closeShots: Staging = {
  Place: ({ tier }) => (tier === 0 ? <ChangingRoom tier={0} /> : <Ground tier={tier} mood="dusk" goal />),
  Scene: ({ player, tier }) => (
    <Act player={player} motion="point-blank" behind={<Moving x={364} y={505} motion=""><Coach tier={tier} motion="shooter" /></Moving>}>
      <Moving x={298} y={484} motion="bullet"><BigBall /></Moving>
      <Moving x={196} y={384} motion="ouch early"><Burst color="#ff8a3d" /></Moving>
    </Act>
  ),
};

/** The garden next door, and what will never come back from it. */
const clearances: Staging = {
  Place: pitchAfter(Outskirts, "day"),
  Scene: ({ player, tier }) => (
    <Act
      player={player}
      motion="kicking"
      behind={
        <>
          {[[330, 372], [372, 360], [414, 374], [350, 334], [394, 330]].map(([x, y]) => <g key={`${x} ${y}`} transform={`translate(${x} ${y})`}><BigBall /></g>)}
          <Moving x={376} y={300} motion="crash"><Burst color="#ffcf33" /></Moving>
          {tier === 0
            ? (
              <>
                {[290, 322, 354, 386, 418, 450].map((x) => <Shape key={x} d={`M${x - 14} 462V372L${x} 356L${x + 14} 372V462Z`} fill="#d9a05c" shade={`M${x + 4} 350H${x + 16}V464H${x + 4}Z`} width={4} />)}
                <Shape d="M340 392H416V430H340Z" fill="#fff" width={4} />
                <path d="M352 402L372 420M372 402L352 420" stroke="#e8413a" strokeWidth="7" strokeLinecap="round" />
                <g transform="translate(396 411) scale(.8)"><Ball /></g>
              </>
            )
            : <g transform="translate(372 462)"><Cage tier={tier} /></g>}
        </>
      }
    >
      <Moving x={252} y={484} motion="cleared"><BigBall /></Moving>
    </Act>
  ),
};

export const Cone = ({ smug = false }: { smug?: boolean }) => (
  <>
    <Shape d="M-34 0L-30-12H30L34 0Z" fill="#ff8a3d" width={4} />
    <Shape d="M-24-12L-8-84Q0-92 8-84L24-12Z" fill="#ff8a3d" shade="M4-90H30V-8H10Z" width={4}><path d="M-22-50H22V-34H-24Z" fill="#fff" /></Shape>
    <path d="M-7-62V-58M7-62V-58" stroke={INK} strokeWidth="5" strokeLinecap="round" />
    {smug && <path d="M-8-26Q2-16 12-28" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />}
  </>
);

const dribbling: Staging = {
  Place: Stands,
  Scene: ({ player, tier }) => (
    <Act player={player} motion="weaving" behind={[-84, 30, 290, 404].map((x, index) => <g key={x} transform={`translate(${x} 486)`}>{tier === 0 ? <Cone smug={index === 2} /> : <Pole tier={tier} />}</g>)}>
      <Moving x={206} y={488} motion="close-control"><g className="rolling"><BigBall /></g></Moving>
      <Moving x={352} y={516} motion="tripped">{tier === 0 ? <Cone smug /> : <Pole tier={tier} />}</Moving>
      <g transform="translate(-26 516)">{tier === 0 ? <Cone /> : <Pole tier={tier} />}</g>
    </Act>
  ),
};

/** A team-mate who never complains: a bucket, a broom and a shirt. Still waiting for the ball. */
export const Mate = () => (
  <>
    <Shape d="M-40 0Q-36-16 0-16Q36-16 40 0Z" fill="#8a5a30" width={4} />
    <Shape d="M-6-12V-130H6V-12Z" fill="#d9a05c" width={4} />
    <Shape d="M-70-196H70V-180H-70Z" fill="#d9a05c" width={4} />
    <Shape d="M-30-206L30-206L66-186L56-150L38-158L42-88H-42L-38-158L-56-150L-66-186Z" fill="#ffe14d" shade="M14-208H70V-84H20Z" width={5} />
    <Shape d="M-44-292H44L34-206H-34Z" fill="#94a9bf" shade="M12-294H48V-204H8Z" width={5} />
    <path d="M-44-292Q0-334 44-292" fill="none" stroke={INK} strokeWidth="5" />
    <circle cx="-15" cy="-260" r="6" fill={INK} /><circle cx="17" cy="-260" r="6" fill={INK} />
    <path d="M-20-238Q0-218 22-240" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
  </>
);

const interceptions: Staging = {
  Place: ({ tier }) => <Ground tier={tier} mood={tier === 0 ? "day" : "night"} goal />,
  Scene: ({ player, tier }) => (
    <Act
      player={player}
      motion="stealing"
      behind={
        <>
          <g transform="translate(-52 500)">{tier === 0 ? <Mate /> : <Mannequin tier={tier} />}</g>
          <Moving x={372} y={505} motion=""><Coach tier={tier} motion="passes-by" /></Moving>
        </>
      }
    >
      <Moving x={312} y={484} motion="stolen"><BigBall /></Moving>
    </Act>
  ),
};

/** The ball hangs from the ceiling. The head goes up by itself. */
const heading: Staging = {
  Place: hallAfter(Gymnasium),
  Scene: ({ player, tier }) => (
    <Act player={player} motion="jumping-at-it">
      <Moving x={300} y={-260} motion="hanging">
        {tier === 0 ? <><path d="M0 0V300" stroke={INK} strokeWidth="8" /><path d="M0 0V300" stroke="#f2e6c8" strokeWidth="3" /></> : <Hanger tier={tier} />}
        <g transform="translate(0 318)"><BigBall /></g>
      </Moving>
      {tier < 2 && [[70, 34], [160, -10], [246, 40]].map(([x, y]) => <Moving key={x} x={x!} y={y!} motion="stars"><Shape d="M0-18L5-6L18-5L8 4L11 17L0 10L-11 17L-8 4L-18-5L-5-6Z" fill="#ffcf33" width={3.5} /></Moving>)}
    </Act>
  ),
};

export const Bus = () => (
  <>
    <Shape d="M-110-180Q-110-200-90-200H100Q116-200 116-180V-20H-110Z" fill="#e8413a" shade="M-110-60H116V-18H-110Z" width={5} />
    <path d="M-92-176H-40V-116H-92ZM-26-176H26V-116H-26ZM40-176H98V-116H40Z" fill="#cfeaff" stroke={INK} strokeWidth="5" />
    <Shape d="M-96-100H-60V-76H-96Z" fill="#ffe14d" width={4} />
    {[-60, 66].map((x) => <g key={x} transform={`translate(${x} -18)`}><g className="do-spin quick"><circle r="24" fill="#4a4356" stroke={INK} strokeWidth="6" /><path d="M-14 0H14M0-14V14" stroke="#dfe5ee" strokeWidth="5" /></g></g>)}
  </>
);

const sprint: Staging = {
  Place: ({ tier }) => (tier === 0 ? <Avenue /> : <Lane tier={tier} sprint />),
  Scene: ({ player, tier }) => (
    <Act player={player} motion="running flat-out" behind={<Moving x={372} y={478} motion="missed">{tier === 0 ? <Bus /> : <Cart tier={tier} />}</Moving>}>
      <Moving x={66} y={150} motion="sweat"><Sweat /></Moving>
      <Moving x={84} y={90} motion="sweat three"><Sweat /></Moving>
      <Moving x={258} y={470} motion="do-rise"><Puff color="#94a9bf" /></Moving>
    </Act>
  ),
};

const DRILLS: Partial<Record<string, Staging>> = {
  shooting, passing, tackling, reflexes, stamina, dribbling, interceptions, heading, sprint, clearances, long_shots: longShots, close_shots: closeShots,
};

/** A skill without a scene of its own borrows one. */
export const drillOf = (skill: string): Staging => DRILLS[skill] ?? shooting;
