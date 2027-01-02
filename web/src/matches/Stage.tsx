/** The scene: who has the ball, who wants it, and where it is. Decorative: the commentary tells what counts. */
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import type { Match, MatchPlayer } from "../../../server/src/api.ts";
import { createRandom } from "../../../server/src/game/random.ts";
import { randomLook } from "../../../server/src/look.ts";
import { Bust, Figure } from "../character/Character.tsx";
import { INK } from "../character/ink.tsx";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Crowd } from "./Crowd.tsx";
import { beatOf, otherSide, type Who } from "./passages.ts";
import { shirts, type Colours } from "./shirts.ts";
import { rateOf, type Story } from "./useStory.ts";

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

/** Players made up by the game have a face drawn from their name. */
const drawingOf = ({ name, drawn }: MatchPlayer) => ({ look: drawn?.look ?? randomLook(createRandom(name)), outfit: drawn?.outfit ?? {} });

interface OnStage {
  match: Match;
  who: Who;
  role: "carrier" | "rival";
  shirt: Colours;
}

function Name({ match, who }: Pick<OnStage, "match" | "who">) {
  const yours = match.you?.side === who.side && match.you.place === who.place;
  return <span className={`stage-name ${who.side === "home" ? "left" : "right"}${yours ? " me" : ""}`}>{match[who.side].players[who.place]!.name}</span>;
}

/** Up close. */
function Fighter({ match, who, role, shirt }: OnStage) {
  return (
    <div className={`fighter ${who.side} ${role}`}>
      <div className="leaving">
        <div className="lunging"><Bust {...drawingOf(match[who.side].players[who.place]!)} shirt={shirt} /></div>
        <Name match={match} who={who} />
      </div>
    </div>
  );
}

/** From a distance, from head to toe. */
function Runner({ match, who, role, shirt }: Omit<OnStage, "role"> & { role: OnStage["role"] | "waller" }) {
  return (
    <div className={`runner ${role}`}>
      <div className="posing"><Figure {...drawingOf(match[who.side].players[who.place]!)} shirt={shirt} /></div>
    </div>
  );
}

/** Behind the whistle of a foul. */
const Burst = () => (
  <svg viewBox="-170 -60 340 120" aria-hidden="true">
    <path d="M-165 8L-112 -6L-138 -38L-76 -26L-62 -56L-22 -32L10 -58L34 -30L84 -54L88 -24L146 -34L116 -4L166 10L112 20L132 48L72 34L50 56L12 36L-26 56L-48 34L-104 50L-102 22Z" fill="#e8413a" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
  </svg>
);

/** What a sliding tackle tears from the pitch. */
const Turf = () => (
  <svg className="stage-turf" viewBox="-60 -50 120 60" aria-hidden="true">
    <g fill="#e9dfc4" stroke={INK} strokeWidth="3"><circle cx="-30" cy="-6" r="13" /><circle cx="26" cy="-8" r="15" /><circle cx="-4" cy="-14" r="17" /></g>
    <path d="M-44 -26l8 -9l3 11ZM-14 -38l4 -11l8 8ZM18 -36l11 -6l-2 12ZM42 -24l10 -4l-5 10Z" fill="#378a22" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
  </svg>
);

export function Stage({ match, story }: { match: Match; story: Story }) {
  const { t } = useLocale();
  const { passage, count, held, revealed } = story;
  const rate = rateOf(story);
  const stage = useRef<HTMLDivElement>(null);
  // Movements under way follow breaks and changes of speed too, which a style could not do.
  useLayoutEffect(() => {
    for (const animation of stage.current?.getAnimations?.({ subtree: true }) ?? []) {
      // Not a rate of 0: the page would forget the movements still to come.
      if (rate === 0) {
        if (animation.playState === "running") animation.pause();
      } else {
        animation.playbackRate = rate;
        if (animation.playState === "paused") animation.play();
      }
    }
  }, [count, revealed, rate]);
  const { carrier, rival, result, shot, wall, ball } = passage;
  const colours = shirts(match);
  const style = { "--beat": `${beatOf(match)}ms`, "--ball": ball, "--view": shot === "freeKick" ? (carrier.side === "home" ? 100 : 0) : ball, "--way": carrier.side === "home" ? 1 : -1 } as CSSProperties;
  return (
    <div ref={stage} className={`match-stage ${shot} ${result}${held ? " held" : ""}${revealed ? " revealed" : ""}`} style={style} aria-hidden="true">
      <div className="stage-view">
        <div className="stage-crowd"><Crowd home={colours.home[0]} away={colours.away[0]} /></div>
        {shot === "close" ? (
          <>
            {/* Whoever won the ball stays where they are for the next passage. */}
            {rival && <Fighter key={`${rival.side} ${rival.place} ${count}`} match={match} who={rival} role="rival" shirt={colours[rival.side]} />}
            <Fighter key={`${carrier.side} ${carrier.place} ${held ? count - 1 : count}`} match={match} who={carrier} role="carrier" shirt={colours[carrier.side]} />
          </>
        ) : (
          <div className="stage-wide" key={`wide ${count}`}>
            {rival && <Runner match={match} who={rival} role="rival" shirt={colours[rival.side]} />}
            {wall.length > 0 && (
              <div className="wall">
                {wall.map((place) => <Runner key={place} match={match} who={{ side: otherSide(carrier.side), place }} role="waller" shirt={colours[otherSide(carrier.side)]} />)}
              </div>
            )}
            <Runner match={match} who={carrier} role="carrier" shirt={colours[carrier.side]} />
            {shot === "tackle" ? <Turf /> : <p className="stage-foul"><Burst /><span>{t("match.shout.foul")}</span></p>}
            <Name match={match} who={carrier} />
            {rival && <Name match={match} who={rival} />}
          </div>
        )}
        <div className="stage-ball" key={`ball ${count}`}><Ball /></div>
        {revealed && <p className="stage-shout">{t(`match.shout.${result}` as MessageKey)}</p>}
      </div>
      <div className="stage-field"><Field /><i><Ball /></i></div>
    </div>
  );
}
