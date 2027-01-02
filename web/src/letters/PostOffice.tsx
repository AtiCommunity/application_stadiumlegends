/** Where the letters wait: the man who sorts them, and the pigeon who brings them. */
import { ShedWalls } from "../activities/rooms.tsx";
import { Pigeon } from "../activities/props.tsx";
import { Floor, Scenery, times } from "../activities/scenery.tsx";
import { Portrait } from "../character/Character.tsx";
import { Jacket } from "../character/clothes.tsx";
import { Group, INK, Shape } from "../character/ink.tsx";

const Envelope = ({ fill = "#fff6dc" }: { fill?: string }) => (
  <>
    <Shape d="M-24-15H24V15H-24Z" fill={fill} width={3.5} />
    <path d="M-23-14L0 4L23-14" fill="none" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
  </>
);

/** One box for each player. Nobody knows who the goat is writing to. */
const Boxes = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 96)`}>
    <Shape d="M0 0H216V222H0Z" fill="#a5622f" shade="M190-4H220V226H190Z" width={6} />
    {times(9).map((box) => (
      <g key={box} transform={`translate(${12 + (box % 3) * 66} ${12 + Math.floor(box / 3) * 68})`}>
        <path d="M0 0H60V60H0Z" fill="#5a3218" stroke={INK} strokeWidth="4" />
        {(box * 5 + x) % 4 !== 0 && <Group x={30} y={42} rotate={box % 2 ? 8 : -7} scale={0.9}><Envelope fill={["#fff6dc", "#ffc2dd", "#bfe6ff"][box % 3]!} /></Group>}
      </g>
    ))}
  </g>
);

const Cap = () => (
  <Group x={160} y={194}>
    <Shape d="M-92-84Q-104-150 0-156Q104-150 92-84Q0-112-92-84Z" fill="#26467f" shade="M40-160H110V-80H56Z" width={6} />
    <Shape d="M-94-84Q0-116 94-84L90-62Q0-92-90-62Z" fill="#ffcf33" width={5} />
    <Shape d="M-84-64Q0-94 84-64Q60-34 0-38Q-60-34-84-64Z" fill="#17110f" width={4} />
    <Group y={-122} scale={0.8}><Envelope /></Group>
  </Group>
);

/** His counter: a stamp, a pile that grows, and the pigeon, who is paid in crumbs. */
const Counter = () => (
  <>
    <Shape d="M-500 18H700V90H-500Z" fill="#a5622f" shade="M-500 52H700V90H-500Z" width={4} />
    <Shape d="M-500 8H700V22H-500Z" fill="#c9803f" width={4} />
    {times(4).map((letter) => <Group key={letter} x={172 - (letter % 2) * 5} y={2 - letter * 8} rotate={letter % 2 ? 5 : -4} scale={0.72}><Envelope fill={letter % 2 ? "#bfe6ff" : "#fff6dc"} /></Group>)}
    <Group x={30} y={9} scale={0.72} flip><Pigeon /></Group>
    <Group x={66} y={2} rotate={-9} scale={0.5}><Envelope fill="#ffc2dd" /></Group>
  </>
);

export const PostOffice = () => (
  <div className="post-office" aria-hidden="true">
    <Scenery>
      <ShedWalls />
      <Floor color="#8a6a42" edge="#6e5330" />
      <Boxes x={32} /><Boxes x={552} />
    </Scenery>
    <Portrait
      look={{ skin: 1, head: 3, eyes: 2, nose: 3, mouth: 2, ears: 2, hair: 0, hairColor: 5, facialHair: 4 }}
      costume={<Jacket fill="#26467f" lapel="#1b3361" tie="#e8413a" pocket="#ffcf33" />}
    >
      <Cap />
    </Portrait>
    <svg className="desk" viewBox="0 0 200 74"><Counter /></svg>
  </div>
);
