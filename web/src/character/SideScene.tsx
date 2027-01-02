/** The player on the village pitch, next to a screen made of words. Decoration only. */
import type { CrestDesign } from "../../../server/src/content/clubs.ts";
import { Crest } from "../matches/Crest.tsx";
import { usePlayer } from "../session/usePlayer.tsx";
import { Character } from "./Character.tsx";
import { INK } from "./ink.tsx";
import { Scene } from "./Scene.tsx";

const Banner = ({ crest }: { crest: CrestDesign | null }) => (
  <svg className="banner" viewBox="0 0 100 220">
    <path d="M50 4V218" stroke={INK} strokeWidth="11" strokeLinecap="round" /><path d="M50 4V218" stroke="#c9803f" strokeWidth="5" strokeLinecap="round" />
    <path d="M4 12H96V116L50 100L4 116Z" fill="#f4ead0" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
    <path d="M1 12H99" stroke={INK} strokeWidth="9" strokeLinecap="round" />
    <g transform="translate(15 -20) scale(.7)"><Crest design={crest} /></g>
  </svg>
);

export function SideScene({ crests = [] }: { /** On banners beside the player. One alone is larger. */ crests?: (CrestDesign | null)[] }) {
  const { me } = usePlayer();
  const player = typeof me === "object" ? me.player : null;
  return (
    <div className="side-scene" data-banners={crests.length || undefined} aria-hidden="true">
      <Scene>
        {crests.map((crest, place) => <Banner key={place} crest={crest} />)}
        {player && <Character look={player.look} outfit={player.outfit} label="" />}
      </Scene>
    </div>
  );
}
