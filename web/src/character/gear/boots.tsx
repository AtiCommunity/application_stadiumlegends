import type { FC, ReactNode } from "react";
import { Both } from "../body.tsx";
import { Group, INK, Ink, Shape } from "../ink.tsx";
import { Line } from "./prints.tsx";

/** Both feet, toes outwards. The ground is at 21, the ankle around 0,-20. */
const Feet = ({ children }: { children: ReactNode }) => <Both>{() => <Group x={-38} y={270}>{children}</Group>}</Both>;

const SHOE = "M-12 -22L13 -22C18 -12 16 0 16 14L-44 14C-48 2 -40 -6 -28 -8C-20 -10 -14 -14 -12 -22Z";
const SHADE = "M-60 6L30 6L30 24L-60 24Z M4 -50L30 -50L30 20L8 20Z";
const SHINE = "M-38 0C-34 -6 -26 -6 -20 -8L-22 -2Z";

const RabbitSlippers = () => (
  <Feet>
    <Shape d="M-20 -14C-34 -40 -28 -52 -20 -46C-14 -40 -14 -26 -12 -12Z" fill="#ffc2dc" width={3.6} />
    <Shape d="M-32 -8C-52 -28 -50 -42 -42 -38C-34 -34 -28 -22 -24 -10Z" fill="#ffc2dc" width={3.6} />
    <Shape d="M-14 -20L16 -20C22 -8 20 6 18 20L-46 20C-58 12 -52 -10 -34 -12C-24 -14 -16 -14 -14 -20Z" fill="#ff8fc0" shade={SHADE} width={4.4} />
    <circle cx="-38" cy="0" r="4" fill={INK} /><circle cx="-24" cy="-1" r="4" fill={INK} />
    <Shape d="M-36 8L-28 8L-32 13Z" fill="#e5304a" width={2} />
    <Line d="M-50 8L-60 5M-50 12L-60 13" width={2.4} />
  </Feet>
);

const Flippers = () => (
  <Feet>
    <Shape d="M-10 -20L14 -20C18 -6 16 6 14 20L-72 22C-80 14 -72 2 -62 2C-40 0 -20 -6 -10 -20Z" fill="#26b8a6" shade={SHADE} light="M-60 8C-44 6 -30 2 -18 -6L-20 0C-34 8 -46 10 -60 12Z" width={4.4} />
    <Line d="M-20 2L-66 12M-14 8L-66 18" width={3} />
    <Line d="M-8 -12L16 -12" width={5} />
  </Feet>
);

const WoodenClogs = () => (
  <Feet>
    <Shape d="M-14 -18L16 -18C20 -4 18 8 18 20L-36 20C-52 18 -60 4 -62 -12C-50 -4 -40 -8 -30 -10C-20 -12 -16 -12 -14 -18Z" fill="#d9a05c" shade={SHADE} light={SHINE} width={4.4} />
    <Ink width={2.8} strokes={[[-46, 6, -30, 0, -10, 2], [-38, 14, -20, 8, 4, 12], [-4, -8, 4, -6, 14, -8]]} />
    <g transform="translate(-34 -2) scale(.7)"><path d="M0 8C-14 -2 -9 -12 0 -5C9 -12 14 -2 0 8Z" fill="#d22b3f" /></g>
  </Feet>
);

const RainBoots = () => (
  <Feet>
    <Shape d="M-16 -50L17 -50C18 -26 18 0 18 20L-46 20C-50 4 -40 -4 -28 -6C-18 -8 -14 -18 -16 -50Z" fill="#ffcf33" shade={SHADE} light="M-10 -46L-4 -46C-4 -26 -6 -12 -12 -4L-14 -8C-10 -20 -10 -34 -10 -46Z" width={4.4} />
    <Shape d="M-18 -52L19 -52L19 -43L-18 -43Z" fill="#e79b1e" width={3.4} />
    <Shape d="M-48 14L20 14L20 21L-48 21Z" fill="#e79b1e" width={3} />
  </Feet>
);

const ClownShoes = () => (
  <Feet>
    <Shape d="M-10 -20L14 -20C18 -6 18 6 18 20L-56 20C-84 20 -82 -14 -58 -14C-44 -14 -36 -4 -26 -6C-16 -8 -12 -12 -10 -20Z" fill="#e5304a" shade={SHADE} light="M-70 -2C-66 -10 -56 -10 -50 -6L-60 0Z" width={4.4} />
    <Shape d="M-60 20C-84 20 -82 -14 -58 -14C-48 -10 -46 10 -50 20Z" fill="#ffcf33" width={3.6} />
    <Line d="M-26 -8C-38 -24 -18 -26 -18 -12C-14 -26 2 -20 -10 -8" width={4.4} color="#3f7fd8" />
  </Feet>
);

const RollerSkates = () => (
  <Feet>
    <g transform="translate(0 -12)">
      <Shape d="M-14 -34L15 -34C18 -16 16 0 16 12L-42 12C-46 0 -38 -6 -28 -8C-18 -10 -14 -16 -14 -34Z" fill="#fff" shade={SHADE} width={4.4} />
      <path d="M-10 -24L15 -12L15 -4L-12 -16Z" fill="#8a5ad0" />
      <Ink width={3} strokes={[[-22, -8, -16, -4, -10, -2], [-15, -16, -10, -11, -4, -10]]} />
    </g>
    <Line d="M-42 4L16 4" width={6} />
    {[-32, 6].map((x) => <circle key={x} cx={x} cy="13" r="8.5" fill="#ff8a3a" stroke={INK} strokeWidth="4.4" />)}
    {[-32, 6].map((x) => <circle key={x} cx={x} cy="13" r="2.4" fill={INK} />)}
  </Feet>
);

const SpringShoes = () => (
  <Feet>
    <g transform="translate(0 -18)"><Shape d={SHOE} fill="#3fae5a" shade={SHADE} light={SHINE} width={4.4} /></g>
    {["M-34 0L-22 5L-34 10L-22 15L-34 20", "M-4 0L8 5L-4 10L8 15L-4 20"].map((d) => (
      <g key={d}><Line d={d} width={8} /><Line d={d} width={3.4} color="#d5dbe4" /></g>
    ))}
    <Line d="M-42 22L16 22" width={5} />
  </Feet>
);

const JetBoots = () => (
  <Feet>
    <g transform="translate(0 -14)">
      <Shape d="M-16 -32L17 -32C20 -14 18 0 18 14L-44 14C-48 2 -40 -6 -28 -8C-18 -10 -16 -18 -16 -32Z" fill="#c3ccda" shade={SHADE} light={SHINE} width={4.4}>
        <path d="M-50 2L20 2L20 7L-50 7Z" fill="#e5304a" />
      </Shape>
      <Shape d="M10 -24C26 -24 26 4 20 10L10 10Z" fill="#e5304a" width={3.6} />
    </g>
    {[-32, -8, 14].map((x) => (
      <g key={x} transform={`translate(${x} 0)`}>
        <Shape d="M-9 2L9 2C10 12 4 18 0 28C-4 18 -10 12 -9 2Z" fill="#ff7a1e" width={3} />
        <path d="M-4 3L4 3C5 9 2 13 0 18C-2 13 -5 9 -4 3Z" fill="#fff3b0" />
      </g>
    ))}
  </Feet>
);

export const BOOTS: Record<string, FC> = {
  "rabbit-slippers": RabbitSlippers,
  "flippers": Flippers,
  "wooden-clogs": WoodenClogs,
  "rain-boots": RainBoots,
  "clown-shoes": ClownShoes,
  "roller-skates": RollerSkates,
  "spring-shoes": SpringShoes,
  "jet-boots": JetBoots,
};
