/** The live scene: who has the ball, who wants it, and where it is. Decorative: the commentary tells what counts. */
import type { CSSProperties } from "react";
import type { Match } from "../../../server/src/api.ts";
import { COLOURS } from "../../../server/src/content/clubs.ts";
import { createRandom } from "../../../server/src/game/random.ts";
import { randomLook } from "../../../server/src/look.ts";
import { Bust } from "../character/Character.tsx";
import { INK } from "../character/ink.tsx";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { usePlayer } from "../session/usePlayer.tsx";
import { Crowd } from "./Crowd.tsx";
import { beatOf, type Side, type Who } from "./passages.ts";
import type { Story } from "./useStory.ts";

type Colours = readonly [string, string];
const WHITE: Colours = ["#ffffff", "#bcc5d6"];
const GREY: Colours = ["#8d97a8", "#657083"];

/** The shirts of both sides. Two clubs in the same colours: the visitors play in white. */
function shirts({ home, away }: Match): Record<Side, Colours> {
  const [own, other] = [home.club.crest?.colours, away.club.crest?.colours];
  return {
    home: COLOURS[own ?? -1] ?? GREY,
    away: own === other ? WHITE : COLOURS[other ?? -1] ?? WHITE,
  };
}

const Ball = () => (
  <svg viewBox="-32 -32 64 64" aria-hidden="true">
    <circle r="28" fill="#fff" stroke={INK} strokeWidth="4" />
    <path d="M0 -11L11 -3L7 10L-7 10L-11 -3Z" fill={INK} />
    <path d="M0 -11V-26M11 -3L25 -8M7 10L16 22M-7 10L-16 22M-11 -3L-25 -8" stroke={INK} strokeWidth="3" />
    <path d="M-9 -27L0 -21L9 -27ZM27 -8L21 0L25 12ZM-27 -8L-21 0L-25 12ZM17 22L8 21L5 28ZM-17 22L-8 21L-5 28Z" fill={INK} />
  </svg>
);

const Field = () => (
  <svg viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true">
    <rect width="400" height="24" fill="#3f9a28" />
    <path d="M200 0V24M0 4H24V20H0M400 4H376V20H400" fill="none" stroke="#fff" strokeWidth="2" opacity=".8" />
  </svg>
);

function Fighter({ match, who, role, shirt }: { match: Match; who: Who; role: "carrier" | "rival"; shirt: Colours }) {
  const { me } = usePlayer();
  const { name } = match[who.side].players[who.place]!;
  const yours = match.you?.side === who.side && match.you.place === who.place;
  const player = yours && typeof me === "object" ? me.player : null;
  return (
    <div className={`fighter ${who.side} ${role}`}>
      <div className="leaving">
        <div className="lunging">
          <Bust look={player?.look ?? randomLook(createRandom(name))} outfit={player?.outfit ?? {}} shirt={shirt} />
        </div>
        <span className={yours ? "me" : undefined}>{name}</span>
      </div>
    </div>
  );
}

export function Stage({ match, story: { passage, count, held, revealed } }: { match: Match; story: Story }) {
  const { t } = useLocale();
  const { carrier, rival, result, ball } = passage;
  const colours = shirts(match);
  const style = { "--beat": `${beatOf(match)}ms`, "--ball": ball, "--way": carrier.side === "home" ? 1 : -1 } as CSSProperties;
  return (
    <div className={`match-stage ${result}${held ? " held" : ""}${revealed ? " revealed" : ""}`} style={style} aria-hidden="true">
      <div className="stage-view">
        <div className="stage-crowd"><Crowd home={colours.home[0]} away={colours.away[0]} /></div>
        {/* Whoever won the ball stays where they are for the next passage. */}
        {rival && <Fighter key={`${rival.side} ${rival.place} ${count}`} match={match} who={rival} role="rival" shirt={colours[rival.side]} />}
        <Fighter key={`${carrier.side} ${carrier.place} ${held ? count - 1 : count}`} match={match} who={carrier} role="carrier" shirt={colours[carrier.side]} />
        <div className="stage-ball" key={`ball ${count}`}><Ball /></div>
        {revealed && <p className="stage-shout">{t(`match.shout.${result}` as MessageKey)}</p>}
      </div>
      <div className="stage-field"><Field /><i><Ball /></i></div>
    </div>
  );
}
