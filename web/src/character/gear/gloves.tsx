import type { FC, ReactNode } from "react";
import { Both } from "../body.tsx";
import { Group, INK, Ink, Shape } from "../ink.tsx";
import { Line, Star } from "./prints.tsx";

/** Both hands, drawn around the palm. */
const Hands = ({ children }: { children: (right: boolean) => ReactNode }) =>
  <Both>{(right) => <Group x={-83} y={168} rotate={6}>{children(right)}</Group>}</Both>;

const HAND = "M-11 -20L12 -20C20 -6 20 12 12 26C2 34 -14 30 -16 20C-25 15 -20 -3 -14 -7Z";
const FINGERS = [[-5, 28, -8, 15, -4, 7], [4, 28, 3, 17, 5, 9]] as const;

const WashingUpGloves = () => (
  <Hands>
    {() => (
      <>
        <Shape d={HAND} fill="#ffe14a" shade="M6 -24L30 -24L30 40L4 40Z" width={4.4} />
        <Ink width={3.2} strokes={FINGERS} />
        <Shape d="M-20 -36L20 -36L15 -16L-14 -16Z" fill="#ffe14a" width={4} />
        <Line d="M-17 -28L18 -28" width={2.8} />
        <circle cx="-16" cy="36" r="5" fill="#e8faff" stroke="#79b8d4" strokeWidth="2.4" /><circle cx="-24" cy="26" r="3.4" fill="#e8faff" stroke="#79b8d4" strokeWidth="2" />
      </>
    )}
  </Hands>
);

const OvenMitts = () => (
  <Hands>
    {() => (
      <>
        <Shape d="M-17 -22L17 -22C28 0 26 30 12 40C0 46 -18 42 -20 24C-34 22 -34 2 -22 2Z" fill="#e5533a" shade="M8 -26L40 -26L40 50L4 50Z" width={4.4}>
          {[-16, 2, 20].map((x) => [-6, 12, 30].map((y) => <circle key={`${x} ${y}`} cx={x} cy={y} r="4" fill="#fff" />))}
        </Shape>
        <Shape d="M-19 -32L20 -32L19 -18L-18 -18Z" fill="#fff" width={3.6} />
        <Line d="M18 -32C28 -42 32 -32 21 -27" width={3.4} />
      </>
    )}
  </Hands>
);

const StringMittens = () => (
  <>
    {/* The string goes behind the neck, as every mother wants it. */}
    <Line d="M-84 146C-70 110 -50 70 -34 24M84 146C70 110 50 70 34 24" width={6} />
    <Line d="M-84 146C-70 110 -50 70 -34 24M84 146C70 110 50 70 34 24" width={2.6} color="#ff8cc6" />
    <Hands>
      {() => (
        <>
          <Shape d="M-14 -16L14 -16C22 0 20 24 10 32C0 38 -14 34 -16 20C-28 18 -28 2 -18 0Z" fill="#7b4fe0" shade="M6 -24L30 -24L30 40L4 40Z" width={4.4}>
            <path d="M-30 4h60v7h-60ZM-30 18h60v7h-60Z" fill="#ff8cc6" />
          </Shape>
          <Shape d="M-16 -26L16 -26L15 -13L-15 -13Z" fill="#ff8cc6" width={3.4} />
        </>
      )}
    </Hands>
  </>
);

const FoamFinger = () => (
  <Hands>
    {(right) => (right ? (
      <>
        <Shape d="M-26 -14C-26 -24 -10 -26 -12 -40L-16 -44C-4 -50 26 -46 28 -30L28 10C20 22 -18 22 -24 12Z" fill="#3f8bff" width={4.4} />
        <Shape d="M-12 6L14 6C16 24 14 46 8 60C2 66 -8 64 -10 56C-14 40 -14 20 -12 6Z" fill="#3f8bff" shade="M4 0L24 0L24 70L2 70Z" width={4.4} />
        <Line d="M-2 -30L6 -36L6 -8M-4 -8L14 -8" width={6} color="#fff" />
      </>
    ) : (
      <>
        <Shape d={HAND} fill="#3f8bff" shade="M6 -24L30 -24L30 40L4 40Z" width={4.4} />
        <Ink width={3.2} strokes={FINGERS} />
      </>
    ))}
  </Hands>
);

const BoxingGloves = () => (
  <Hands>
    {() => (
      <>
        <Shape d="M-16 -16L16 -16C34 -4 34 32 14 40C-2 46 -26 40 -26 22C-34 16 -32 -4 -18 -6Z" fill="#d22b3f" shade="M12 -24L44 -24L44 50L2 50C16 30 18 0 12 -24Z" light="M-20 16C-22 2 -12 -4 -6 -4C-14 2 -14 10 -14 20Z" width={4.4} />
        <Ink width={3.4} strokes={[[-18, 20, -8, 24, -4, 12]]} />
        <Shape d="M-17 -34L17 -34L17 -14L-17 -14Z" fill="#fff" width={3.6} />
        <Line d="M-8 -30L8 -18M8 -30L-8 -18" width={2.8} />
      </>
    )}
  </Hands>
);

const LobsterClaws = () => (
  <Hands>
    {() => (
      <>
        <Shape d="M-10 -24L12 -24C34 -10 36 26 16 52C12 40 8 30 2 24C-2 32 -10 40 -20 44C-34 24 -30 -8 -10 -24Z" fill="#f0502e" shade="M14 -30L44 -30L44 60L8 60C24 30 24 0 14 -30Z" light="M-20 20C-24 4 -18 -8 -8 -14C-14 0 -14 10 -14 24Z" width={4.4} />
        <Ink width={3} strokes={[[8, 30, 12, 26, 18, 28], [-8, 30, -12, 26, -18, 28]]} />
        <Shape d="M-12 -36L14 -36L14 -22L-12 -22Z" fill="#c93a1c" width={3.6} />
      </>
    )}
  </Hands>
);

const FryingPans = () => (
  <Hands>
    {() => (
      <>
        <Line d="M0 6L-14 34" width={15} /><Line d="M0 6L-14 34" width={7} color="#8a5a2b" />
        <circle cx="-24" cy="46" r="25" fill="#565d6b" stroke={INK} strokeWidth="5" />
        <circle cx="-24" cy="46" r="17" fill="#3a404c" />
        <path d="M-36 46C-38 36 -26 32 -18 38C-8 38 -10 52 -18 54C-26 60 -36 54 -36 46Z" fill="#fff" />
        <circle cx="-24" cy="46" r="5.4" fill="#ffc21a" />
        <Shape d="M-10 -8L12 -6L10 12L-12 10Z" fill="#4a4356" width={3.6} />
        <Ink width={2.8} strokes={[[-10, 2, 0, 4, 10, 4]]} />
      </>
    )}
  </Hands>
);

const BallMagnets = () => (
  <Hands>
    {() => (
      <>
        <Shape d="M-26 -18C-28 -30 28 -30 26 -18L26 30L9 30L9 0C8 -8 -8 -8 -9 0L-9 30L-26 30Z" fill="#e5304a" shade="M14 -32L40 -32L40 40L16 40Z" width={4.4}>
          <path d="M-30 17H30V36H-30Z" fill="#e9eef5" />
        </Shape>
        <Line d="M-22 40L-26 50M-14 40L-12 50M14 40L12 50M22 40L26 50" width={3.6} color="#ffe14a" />
        <g transform="translate(0 46) scale(.9)"><Star fill="#fff6a8" /></g>
      </>
    )}
  </Hands>
);

export const GLOVES: Record<string, FC> = {
  "washing-up-gloves": WashingUpGloves,
  "oven-mitts": OvenMitts,
  "string-mittens": StringMittens,
  "foam-finger": FoamFinger,
  "boxing-gloves": BoxingGloves,
  "lobster-claws": LobsterClaws,
  "frying-pans": FryingPans,
  "ball-magnets": BallMagnets,
};
