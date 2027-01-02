import type { Club } from "../../../server/src/api.ts";
import { Shape } from "../character/ink.tsx";
import { Pattern, type Kit } from "../character/kit.tsx";
import { Crest } from "./Crest.tsx";

/** A shirt seen from the front, 120 by 108. */
export const Cloth = ({ kit: { cloth, trim, pattern } }: { kit: Kit }) => (
  <Shape d="M40 6Q60 20 80 6L96 12L117 42L97 56L90 46V104H30V46L23 56L3 42L24 12Z" fill={cloth[0]} shade="M78 0H120V108H70Q84 60 78 0Z" width={5}>
    {/* The sleeves keep the colour of the cloth. */}
    <svg x="30" y="6" width="60" height="98" viewBox="-60 -10 120 164" preserveAspectRatio="none"><Pattern pattern={pattern} trim={trim} /></svg>
    <path d="M40 6Q60 32 80 6L74 0H46ZM0 36L26 62L32 52L8 30ZM120 36L94 62L88 52L112 30ZM28 96H92V108H28Z" fill={trim?.[0] ?? cloth[1]} />
  </Shape>
);

/** A shirt alone. Decorative. */
export const Hanger = ({ kit }: { kit: Kit }) => <svg viewBox="0 0 120 108" aria-hidden="true"><Cloth kit={kit} /></svg>;

/** The shirt of a side, with its crest. Decorative: the name of the club is written next to it. */
export const Jersey = ({ crest, kit }: { crest: Club["crest"]; kit: Kit }) => <div className="jersey"><Hanger kit={kit} /><Crest design={crest} /></div>;
