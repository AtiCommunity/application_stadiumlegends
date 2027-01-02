/** The scene: who has the ball, who wants it, and where it is. Decorative: the commentary tells what counts. */
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import type { Match, MatchPlayer } from "../../../server/src/api.ts";
import { createRandom } from "../../../server/src/game/random.ts";
import { randomLook, type Look } from "../../../server/src/look.ts";
import { Bust, Figure } from "../character/Character.tsx";
import { INK, Shape } from "../character/ink.tsx";
import type { Kit } from "../character/kit.tsx";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Crowd } from "./Crowd.tsx";
import { atGoal, BEATS, holder, otherSide, SHOTS, type Passage, type Who } from "./passages.ts";
import { shirts } from "./shirts.ts";
import { rateOf, type Story } from "./useStory.ts";

const Ball = () => (
  <svg viewBox="-32 -32 64 64" aria-hidden="true">
    <circle r="28" fill="#fff" stroke={INK} strokeWidth="4" />
    <path d="M0 -11L11 -3L7 10L-7 10L-11 -3Z" fill={INK} />
    <path d="M0 -11V-26M11 -3L25 -8M7 10L16 22M-7 10L-16 22M-11 -3L-25 -8" stroke={INK} strokeWidth="3" />
    <path d="M-9 -27L0 -21L9 -27ZM27 -8L21 0L25 12ZM-27 -8L-21 0L-25 12ZM17 22L8 21L5 28ZM-17 22L-8 21L-5 28Z" fill={INK} />
  </svg>
);

/** Its lines keep their proportions, however long the pitch is. */
const Area = () => (
  <svg viewBox="0 0 80 100">
    <path d="M0 12H52V88H0M0 32H21V68H0M52 36Q66 50 52 64" fill="none" stroke="#fff" strokeWidth="5" />
  </svg>
);

const Field = () => (
  <div className="field-lines" aria-hidden="true">
    <Area />
    <svg viewBox="0 0 60 100"><path d="M30 0V100M6 50A24 24 0 1 1 54 50A24 24 0 1 1 6 50" fill="none" stroke="#fff" strokeWidth="5" /></svg>
    <Area />
  </div>
);

/** Players made up by the game have a face drawn from their name. */
const lookOf = ({ name, drawn }: MatchPlayer) => drawn?.look ?? randomLook(createRandom(name));

interface OnStage {
  match: Match;
  who: Who;
  role: "carrier" | "rival" | "beaten" | "leaver" | "receiver";
  shirt: Kit;
}

function drawnOf(match: Match, { side, place }: Who, shirt: Kit) {
  const player = match[side].players[place]!;
  return { look: lookOf(player), shirt: { ...shirt, number: player.number } };
}

/** Not the name of the side: `home` is also a page. */
const edgeOf = ({ side }: Who) => (side === "home" ? "left" : "right");

/** At the foot of the frame, at the edge of their side: nobody is hidden. */
function Name({ match, who }: Pick<OnStage, "match" | "who">) {
  const yours = match.you?.side === who.side && match.you.place === who.place;
  const { name, number } = match[who.side].players[who.place]!;
  return <span className={`stage-name ${edgeOf(who)}${yours ? " me" : ""}`}><b>{number}</b> {name}</span>;
}

/** Up close. */
function Fighter({ match, who, role, shirt }: OnStage) {
  return (
    <div className={`fighter ${edgeOf(who)} ${role}`} data-who={`${who.side} ${who.place}`}>
      <div className="leaving">
        <div className="lunging"><Bust {...drawnOf(match, who, shirt)} /></div>
      </div>
    </div>
  );
}

/** From a distance, from head to toe. */
function Runner({ match, who, role, shirt }: Omit<OnStage, "role"> & { role: "carrier" | "rival" | "waller" }) {
  return (
    <div className={`runner ${role}`}>
      <div className="posing"><Figure {...drawnOf(match, who, shirt)} /></div>
    </div>
  );
}

/** Behind the whistle of a foul. */
const Burst = () => (
  <svg viewBox="-170 -60 340 120" aria-hidden="true">
    <path d="M-165 8L-112 -6L-138 -38L-76 -26L-62 -56L-22 -32L10 -58L34 -30L84 -54L88 -24L146 -34L116 -4L166 10L112 20L132 48L72 34L50 56L12 36L-26 56L-48 34L-104 50L-102 22Z" fill="#e8413a" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
  </svg>
);

/** What two players who collide tear from the pitch. */
const Turf = () => (
  <svg className="stage-turf" viewBox="-60 -50 120 60" aria-hidden="true">
    <g fill="#e9dfc4" stroke={INK} strokeWidth="3"><circle cx="-30" cy="-6" r="13" /><circle cx="26" cy="-8" r="15" /><circle cx="-4" cy="-14" r="17" /></g>
    <path d="M-44 -26l8 -9l3 11ZM-14 -38l4 -11l8 8ZM18 -36l11 -6l-2 12ZM42 -24l10 -4l-5 10Z" fill="#378a22" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
  </svg>
);

const REFEREE: Look = { skin: 0, head: 3, eyes: 2, nose: 4, mouth: 2, ears: 2, hair: 0, hairColor: 0, facialHair: 2 };

/** Comes up in the middle, blows, and goes back down. */
const Referee = () => (
  <div className="referee">
    <Bust look={REFEREE} shirt={{ cloth: ["#f5d90a", "#d8a800"], trim: ["#26262e", "#101014"] }} />
    <svg className="whistle" viewBox="-40 -30 80 60" aria-hidden="true">
      <Shape d="M-34 -10H4V-16H14V-8A18 18 0 1 1 -8 8H-34Z" fill="#c3cad8" shade="M-8 8A18 18 0 0 0 30 8V30H-20Z" width={4}>
        <circle cx="10" cy="8" r="6" fill={INK} />
      </Shape>
      <path className="blowing" d="M22 -18L32 -28M28 -8L40 -12M12 -22L14 -34" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
    </svg>
  </div>
);

const sceneryAt = (view: number) => `translateX(calc((100cqw - 100%) * ${view / 100}))`;
const ballAt = (ball: number) => `translateX(${ball}%)`;

/** When the ball is at its furthest, in beats: when it is won or shot, otherwise at the end of the passage. */
const turnOf = (result: Passage["result"]) => (result === "pass" || result === "kept" ? BEATS.passage : 2.4);

/** How long the view takes to go to a free kick, or to follow a long ball, in beats. */
const PAN = 1;
const LONG = 1.3;

/** Somewhere to be, when, as a share of the movement, and how to get there. */
type Stop = readonly [transform: string, offset: number, easing?: string];

/** Nothing stops, turns back or rushes off at once. */
const FAR = "ease-in-out";
const BEFORE_TURN = "cubic-bezier(.4, .4, .75, 1)";
const AFTER_TURN = "cubic-bezier(.3, 0, .6, .6)";
const FLIGHT = "cubic-bezier(.3, .15, .7, .85)";

/** A ball that crosses the pitch: kicked there, in beats, and down after that many for a shot, or a pass. */
const KICKED = 1.2;
const DOWN = { shot: 2.8, pass: 2.6 };

/** The ball of the small pitch moves as in the original game, where it rests, then goes on all at once: for how long, and from when, in beats. */
const HOP = { lasts: 0.8, run: 0.3, landed: 1.4, pass: 2.24, shot: 2.5 };
/** Where the small pitch shows a ball that reaches the goal. */
const AT_GOAL = 97;

/** The way of that ball, from where the passage starts. */
function hops({ carrier: { side }, result, pass, start, ball, end }: Passage, long: boolean): Stop[] {
  const stops: Stop[] = [];
  let place = start;
  const hop = (to: number, from: number) => {
    stops.push([ballAt(place), from / BEATS.passage], [ballAt(to), (from + HOP.lasts) / BEATS.passage, "ease-in-out"]);
    place = to;
  };
  if (pass) hop(end, HOP.pass);
  else {
    hop(ball, long ? HOP.landed : HOP.run);
    if (result === "lost" || result === "block") hop(end, turnOf(result));
    else if (SHOTS.includes(result)) hop(side === "home" ? AT_GOAL : 100 - AT_GOAL, HOP.shot);
  }
  return [...stops, [ballAt(place), 1]];
}

/** Moves the scenery or the ball of the small pitch, from wherever they are. */
function travel(element: Element, stops: readonly Stop[], duration: number) {
  const from = getComputedStyle(element).transform;
  for (const animation of element.getAnimations()) animation.cancel();
  // Kept once it is over: the next one starts from there.
  const frames: Stop[] = [[from, 0], ...stops];
  element.animate(frames.map(([transform, offset], index) => ({ transform, offset, easing: frames[index + 1]?.[2] ?? "linear" })), { duration, fill: "forwards" });
}

const MOVING = "(prefers-reduced-motion: no-preference)";

export function Stage({ match, story }: { match: Match; story: Story }) {
  const { t } = useLocale();
  const { passage, before, beat, count, held, since, revealed } = story;
  const { carrier, rival, receiver, beaten, foul, result, shot, wall, start, ball, end } = passage;
  const rate = rateOf(story);
  const stage = useRef<HTMLDivElement>(null);
  // From one goal to the other. A shot is taken in front of the goal, and so is a free kick.
  const goal = carrier.side === "home" ? 100 : 0;
  const view = atGoal(passage) ? goal : end;
  const long = before !== null && start !== before.end;
  // Whoever had the ball and does not go on with it.
  const last = before && (!held || shot === "freeKick") ? holder(before) : null;
  const leaver = last?.place === undefined ? null : { side: last.side, place: last.place };
  // Whoever takes the kick-off goes on.
  const friend = shot === "kickOff" ? null : receiver;
  const scenery = useRef<HTMLDivElement>(null);
  const spot = useRef<HTMLElement>(null);
  const seen = useRef(-1);
  useLayoutEffect(() => {
    if (seen.current === count || scenery.current!.animate === undefined || !matchMedia(MOVING).matches) return;
    // Already there on arrival.
    const arriving = seen.current < 0;
    seen.current = count;
    const turn = turnOf(result) / BEATS.passage;
    const pan = PAN / BEATS.passage;
    const ways = (at: (place: number) => string, there: number, last: number): Stop[] => passage.far ? [
      // The run, unless a long ball has just come.
      [at(there), KICKED / BEATS.passage], [at(last), DOWN[atGoal(passage) ? "shot" : "pass"] / BEATS.passage, FLIGHT], [at(last), 1],
    ] : [
      // It flies, or rolls, to the friend who waits for it.
      ...(passage.pass ? [[at(there), 0.56], [at(there + (last - there) * 0.95), 0.8, FAR]] as const : turn < 1 ? [[at(there), turn, BEFORE_TURN] as const] : []),
      [at(last), 1, turn < 1 ? AFTER_TURN : undefined],
    ];
    const duration = arriving ? 0 : beat * BEATS.passage;
    const first = (at: string) => (long ? [[at, LONG / BEATS.passage, FAR] as const] : []);
    travel(spot.current!, [...first(ballAt(start)), ...(passage.far ? ways(ballAt, ball, atGoal(passage) ? 50 + (AT_GOAL - 50) * (goal ? 1 : -1) : end) : hops(passage, long))], duration);
    travel(scenery.current!, !before || shot === "freeKick" ? [[sceneryAt(view), pan, FAR], [sceneryAt(view), 1]]
      : atGoal(passage) && !passage.far ? [...first(sceneryAt((start + goal) / 2)), ...ways(sceneryAt, view, view)]
        : [...first(sceneryAt(start)), ...ways(sceneryAt, ball, view)], duration);
  });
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
  const colours = shirts(match);
  const wayOf = ({ carrier: { side } }: Passage) => (side === "home" ? 1 : -1);
  const style = { "--beat": `${beat}ms`, "--way": wayOf(passage), "--was": wayOf(before ?? passage) } as CSSProperties;
  // Where the ball comes from.
  const after = !before ? "" : before.shot === "kickOff" ? " after-kickOff"
    : ` after-${before.shot === "freeKick" ? "kick after-kick-" : ""}${before.result}${before.pass ? ` after-pass-${before.pass}` : ""}`;
  return (
    <div ref={stage} className={`match-stage ${shot} ${result === "foul" ? "lost foul" : result}${held ? " held" : ""}${revealed ? " revealed" : ""}${long ? " long" : ""}${passage.pass ? ` pass-${passage.pass}` : ""}${passage.far ? " match-far" : ""}${passage.header ? " match-headed" : ""}${after}`} style={style} aria-hidden="true">
      <div className="stage-frame">
        <div className="stage-view">
          <div ref={scenery} className="stage-crowd" style={{ transform: sceneryAt(view) }}><Crowd home={colours.home.cloth[0]} away={colours.away.cloth[0]} /></div>
          {/* The same elements as in the passage before. */}
          {leaver && <Fighter key={`${leaver.side} ${leaver.place} ${count - 1}`} match={match} who={leaver} role="leaver" shirt={colours[leaver.side]} />}
          {shot !== "freeKick" ? (
            <>
              {beaten && <Fighter key={`${beaten.side} ${beaten.place} ${count}`} match={match} who={beaten} role="beaten" shirt={colours[beaten.side]} />}
              {/* Whoever won the ball stays where they are for the next passage. */}
              {rival && <Fighter key={`${rival.side} ${rival.place} ${count}`} match={match} who={rival} role="rival" shirt={colours[rival.side]} />}
              {friend && <Fighter key={`${friend.side} ${friend.place} ${count}`} match={match} who={friend} role="receiver" shirt={colours[friend.side]} />}
              <Fighter key={`${carrier.side} ${carrier.place} ${since}`} match={match} who={carrier} role="carrier" shirt={colours[carrier.side]} />
              {shot === "tackle" && <Turf key={`turf ${count}`} />}
              {shot === "kickOff" && <Referee key={`referee ${count}`} />}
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
            </div>
          )}
          <div className="stage-ball" key={`ball ${count}`}><div className="sizing"><Ball /></div></div>
          {foul && <p className="stage-foul" key={`foul ${count}`}><Burst /><span>{t("match.shout.foul")}</span></p>}
          {!before && count > 0 && <div className="stage-cut" key={`cut ${count}`} />}
          {revealed && <p className="stage-shout">{t(`match.shout.${result}` as MessageKey)}</p>}
        </div>
        <p className="stage-names">
          {[carrier, rival ?? beaten].map((who) => who && <Name key={`${who.side} ${who.place}`} match={match} who={who} />)}
        </p>
      </div>
      <div className="stage-field"><Field /><i ref={spot} style={{ transform: ballAt(end) }}><Ball /></i></div>
    </div>
  );
}
