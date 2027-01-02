import { useEffect, useReducer, useRef } from "react";
import type { Match } from "../../../server/src/api.ts";
import { attackFrom, BEAT, BEATS, foulOf, holder, lengthOf, passageAfter, passageAt, passageOf, stretchOf, wayTo, type Attack, type Passage, type Who } from "./passages.ts";

/** Any faster, a passage would be over before anybody sees who has the ball. */
export const SPEEDS = [1, 2] as const;
/** In beats, in a replay: from one moment to the next, and from the last one to the final whistle. */
const BETWEEN = 15;
const AFTER = 6;
/** The usual length of a made-up passage, and what is too little for one more. */
const USUAL = 4.6;
const LITTLE = 3.6;
/** At the latest from then on, the ball goes to the side that attacks next. */
const SOON = 10;
/** How much faster or slower passages go, without anybody noticing, for a live attack to come in time. */
const FIT = { least: 0.85, most: 1.2 };
/** In milliseconds, in a live match: what the server needs to answer, and how often a scene that waits for it looks again. */
const ANSWER = 600;
/** In beats: so long after an attack that the news of it must be lost. */
const LOST = -3000 / BEAT;
const WAIT = 200;

export interface Story {
  /** `live`: as it happens. `replay`: behind the real match, or after it. `over`: the result. */
  mode: "live" | "replay" | "over";
  paused: boolean;
  /** Of a replay. */
  speed: number;
  /** The match as the rest of the screen may tell it: a moment stays out of it until its duel is over. */
  shown: Match;
  passage: Passage;
  /** The one it goes on from: none after a cut, such as a new start. */
  before: Passage | null;
  /** Changes with each passage. */
  count: number;
  /** The carrier got the ball in the passage before, and is still there. */
  held: boolean;
  /** The passage, by its `count`, where the carrier came into the scene. */
  since: number;
  /** In milliseconds. */
  beat: number;
  /** The result of a moment is on screen. */
  revealed: boolean;
}

interface State extends Story {
  latest: Match;
  /** The passage is a moment of the commentary. */
  moment: boolean;
  /** Which made-up passage it is, or comes next. */
  step: number;
  /** In a replay: how long until the next moment, in beats. */
  left: number;
  /** How many times the scene has waited for the answer of the server. */
  waits: number;
}

export type Order = "pause" | "resume" | "restart" | "faster" | "skip";
/** `left`: how long until the next moment of a live match, in beats. */
type Event = Order | "reveal" | { left: number } | Match;


function start(match: Match): State {
  const step = Math.max(0, Math.floor((Date.parse(match.now) - Date.parse(match.kickOff)) / BEAT / USUAL));
  const passage = passageAt(match, step);
  return {
    mode: match.end ? "over" : "live", paused: false, speed: 1, latest: match, shown: match, passage, beat: BEAT * stretchOf(passage),
    before: null, count: 0, held: false, since: 0, revealed: false, moment: false, step, left: 0, waits: 0,
  };
}

/** The match as it was after that many moments. */
function upTo(match: Match, told: number): Match {
  const moments = match.moments.slice(0, told);
  const goals = (side: "home" | "away") => moments.filter((moment) => moment.side === side && moment.action === "goal").length;
  const second = told === match.moments.length || moments.some(({ minute }) => minute > 45);
  return { ...match, moments, score: [goals("home"), goals("away")], halfTime: second ? match.halfTime : null, end: null };
}

const holds = (before: Passage, { side, place }: Who) => {
  const last = holder(before);
  return last.side === side && last.place === place;
};

function play(before: State, passage: Passage, fit = 1): Pick<State, "passage" | "before" | "count" | "held" | "since" | "revealed" | "beat" | "waits"> {
  const held = holds(before.passage, passage.carrier);
  const stayed = before.passage.result === "kept" || before.passage.shot === "kickOff";
  const since = !held ? before.count + 1 : stayed ? before.since : before.count;
  return { passage, before: before.passage, count: before.count + 1, held, since, revealed: false, beat: BEAT * stretchOf(passage) * fit, waits: 0 };
}

/** What the server has just said. */
function hear(before: State, match: Match): State {
  if (match.id !== before.latest.id) return { ...start(match), count: before.count + 1, since: before.count + 1 };
  // Whoever watches the past goes on: the news wait for their turn.
  if (before.mode === "replay") return { ...before, latest: match };
  const waiting = before.latest.moments.length > before.shown.moments.length;
  const fresh = match.moments.length - before.latest.moments.length;
  // The final whistle lets the moment before it finish.
  if (waiting && fresh === 0) return { ...before, latest: match };
  // After a long sleep, there is nothing left to wait for.
  if (fresh > 1 || (fresh > 0 && match.end)) return { ...before, mode: match.end ? "over" : "live", latest: match, shown: match, revealed: before.moment };
  // The passage under way goes to its end first: cut short, everybody would jump. Moments are further apart than a passage lasts.
  return { ...before, latest: match, shown: fresh > 0 || match.end ? before.shown : match };
}

/** One made-up passage, which leaves just the time for those that bring the ball to the next attack. */
function makeUp(before: State, attack: Attack | null, left: number): State {
  const step = before.step + 1;
  const way = attack ? wayTo(attack, before.passage) : 0;
  const free = !attack || left - way >= LITTLE;
  // As in the original game, an attack goes in one go from one half to the goal: until then, anybody has the ball.
  const aim = !attack || (free && left - way >= Math.max(SOON, attackFrom(attack, before.passage))) ? undefined : { side: attack.side, ...(!free && { place: attack.actor, kind: attack.kind }) };
  // They already have it: only the foul is missing.
  const ready = attack?.foul && !free && way === lengthOf({ result: "foul" });
  const passage = (ready && foulOf(attack, before.passage)) || passageAfter(before.latest, step, before.passage, aim);
  const length = lengthOf(passage);
  const rest = attack ? wayTo(attack, passage) : 0;
  const others = Math.max(0, Math.round((left - length - rest) / USUAL)) * USUAL;
  const fit = before.mode === "live" && attack ? Math.min(FIT.most, Math.max(FIT.least, left / (length + others + rest))) : 1;
  return { ...before, ...play(before, passage, fit), moment: false, step, left: left - length };
}

function goOn(before: State, left: number): State {
  const { mode, latest, shown } = before;
  const told = shown.moments.length;
  const next = latest.moments[told];
  if (!next) {
    if (mode === "live" || !latest.end) {
      if (latest.end) return { ...before, mode: "over", shown: latest };
      // The replay may just have caught up with the real match.
      const live: State = { ...before, mode: "live", shown: latest };
      // Without news for too long, such as a lost connection, the match goes on.
      const attack = left < LOST ? null : latest.next;
      // The ball is there, and the news are about to come: nobody starts anything else.
      if (attack && left < LITTLE && wayTo(attack, before.passage) === 0) return { ...live, waits: before.waits + 1 };
      return makeUp(live, attack, left);
    }
    return left < LITTLE ? { ...before, mode: "over", shown: latest } : makeUp(before, null, left);
  }
  const way = wayTo(next, before.passage);
  // So late that others have happened too: no time to bring the ball there.
  const late = mode === "live" && latest.moments.length > told + 2;
  if (!late && (way > 0 || left >= LITTLE)) return makeUp(before, next, left);
  const passage = passageOf(next, before.passage);
  return {
    ...before, ...play(before, { ...passage, foul: passage.foul && before.passage.result !== "foul" }),
    // An empty goal does not stay empty for long.
    moment: true, left: latest.moments[told + 1]?.kind === "empty" ? 0 : latest.moments.length > told + 1 ? BETWEEN : AFTER,
  };
}

function reveal(before: State): State {
  return { ...before, shown: upTo(before.latest, before.shown.moments.length + 1), revealed: true };
}

function tell(before: State, event: Event): State {
  if (typeof event === "object") return "left" in event ? goOn(before, before.mode === "live" ? event.left : before.left) : hear(before, event);
  const { latest } = before;
  switch (event) {
    case "reveal": return reveal(before);
    // From a live match, whatever happens meanwhile is told after the break.
    case "pause": return { ...before, mode: "replay", paused: true, left: before.mode === "live" ? 0 : before.left };
    case "resume": return { ...before, paused: false };
    case "restart": return {
      ...before, mode: "replay", paused: false, shown: upTo(latest, 0), passage: passageAt(latest, 0), before: null,
      count: before.count + 1, held: false, since: before.count + 1, revealed: false, moment: false, step: 0, left: BETWEEN - BEATS.passage, beat: BEAT, waits: 0,
    };
    case "faster": return { ...before, speed: SPEEDS[(SPEEDS.findIndex((speed) => speed === before.speed) + 1) % SPEEDS.length]! };
    case "skip": return { ...goOn({ ...before, mode: "live", paused: false, shown: latest }, SOON), before: null, held: false };
  }
}

/** How fast the passages go: 0 during a break. */
export const rateOf = ({ mode, paused, speed }: Story): number => (paused ? 0 : mode === "replay" ? speed : 1);

/** Plays a match, live or again, one passage after another. */
export function useStory(match: Match): [Story, (order: Order) => void] {
  const [state, dispatch] = useReducer(tell, match, start);
  if (state.latest !== match) dispatch(match);

  const { beat, count, latest, moment, mode, revealed, waits } = state;
  const over = mode === "over";
  const lasts = moment ? BEATS.moment : BEATS.passage * beat / BEAT;
  const rate = rateOf(state);
  /** When the latest news came: the clock of the server went on since. */
  const heard = useRef({ latest, at: 0 });
  useEffect(() => {
    heard.current = { latest, at: Date.now() };
  }, [latest]);
  /** How much of the passage has been played, in beats: breaks and changes of speed keep it. */
  const played = useRef({ count: -1, beats: 0 });
  useEffect(() => {
    if (played.current.count !== count) played.current = { count, beats: 0 };
    if (over || rate === 0) return;
    const { beats } = played.current;
    const since = Date.now();
    const at = (due: number, tell: () => void) => window.setTimeout(tell, Math.max(waits ? WAIT : 0, Math.max(0, due - beats) * BEAT / rate));
    const next = () => {
      const { latest: { now, next }, at } = heard.current;
      dispatch({ left: next ? (Date.parse(next.at) + ANSWER - Date.parse(now) - (Date.now() - at)) / BEAT : 0 });
    };
    const timers = [at(lasts, next)];
    if (moment && !revealed) timers.push(at(BEATS.result, () => dispatch("reveal")));
    return () => {
      timers.forEach(clearTimeout);
      played.current.beats = beats + (Date.now() - since) * rate / BEAT;
    };
  }, [count, lasts, moment, over, rate, revealed, waits]);

  return [state, dispatch];
}
