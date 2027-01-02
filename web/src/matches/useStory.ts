import { useEffect, useReducer, useRef } from "react";
import type { Match } from "../../../server/src/api.ts";
import { BEAT, BEATS, foulOf, liveRate, passageAfter, passageAt, passageOf, stretchOf, type Passage, type Who } from "./passages.ts";

export const SPEEDS = [1, 2, 4] as const;
/** Made-up passages before each moment of a replay. */
const BETWEEN = 4;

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
  /** The carrier won the ball in the passage before, and is still there. */
  held: boolean;
  /** The result of a moment is on screen. */
  revealed: boolean;
}

interface State extends Story {
  latest: Match;
  /** The passage is a moment of the commentary. */
  moment: boolean;
  /** Which made-up passage it is, or comes next. */
  step: number;
  /** In a replay: how many made-up passages since the last moment. */
  between: number;
}

export type Order = "pause" | "resume" | "restart" | "faster" | "skip";
type Event = Order | "reveal" | "next" | Match;

const same = (one: Who | null, other: Who) => one !== null && one.side === other.side && one.place === other.place;

function start(match: Match): State {
  const step = Math.max(0, Math.floor((Date.parse(match.now) - Date.parse(match.kickOff)) * liveRate(match) / BEAT / BEATS.passage));
  return {
    mode: match.end ? "over" : "live", paused: false, speed: 1, latest: match, shown: match,
    passage: passageAt(match, step), before: null, count: 0, held: false, revealed: false, moment: false, step, between: 0,
  };
}

/** The match as it was after that many moments. */
function upTo(match: Match, told: number): Match {
  const moments = match.moments.slice(0, told);
  const goals = (side: "home" | "away") => moments.filter((moment) => moment.side === side && moment.action === "goal").length;
  const second = told === match.moments.length || moments.some(({ minute }) => minute > 45);
  return { ...match, moments, score: [goals("home"), goals("away")], halfTime: second ? match.halfTime : null, end: null };
}

function play(before: State, passage: Passage): Pick<State, "passage" | "before" | "count" | "held" | "revealed"> {
  const held = ["lost", "block"].includes(before.passage.result) && same(before.passage.rival, passage.carrier);
  return { passage, before: before.passage, count: before.count + 1, held, revealed: false };
}

/** What the server has just said. */
function hear(before: State, match: Match): State {
  if (match.id !== before.latest.id) return { ...start(match), count: before.count + 1 };
  // Whoever watches the past goes on: the news wait for their turn.
  if (before.mode === "replay") return { ...before, latest: match };
  const waiting = before.latest.moments.length > before.shown.moments.length;
  const fresh = match.moments.length - before.latest.moments.length;
  // The final whistle lets the moment before it finish.
  if (waiting && fresh === 0) return { ...before, latest: match };
  // After a long sleep, or once the match is over, there is nothing left to wait for.
  if (match.end || fresh > 1) return { ...before, mode: match.end ? "over" : "live", latest: match, shown: match, revealed: before.moment };
  // The passage under way goes to its end first: cut short, everybody would jump. Moments are further apart than a passage lasts.
  return { ...before, latest: match, shown: fresh > 0 ? before.shown : match };
}

function goOn(before: State): State {
  const { mode, latest, shown, between } = before;
  const step = before.step + 1;
  const next = latest.moments[shown.moments.length];
  const madeUp = { ...before, ...play(before, passageAfter(latest, step, before.passage, next?.side)), moment: false, step };
  if (mode === "live") {
    if (next) return { ...before, ...play(before, passageOf(next, before.passage)), moment: true };
    return latest.end ? { ...before, mode: "over", shown: latest } : { ...madeUp, shown: latest };
  }
  // The replay has caught up with the real match.
  if (!next && !latest.end) return { ...madeUp, mode: "live", shown: latest };
  // Here the free kick is known in time to see the foul first.
  const foul = next && foulOf(next, before.passage);
  if (between < BETWEEN) return { ...madeUp, ...(foul && between === BETWEEN - 1 && play(before, foul)), between: between + 1 };
  if (!next) return { ...before, mode: "over", shown: latest };
  return { ...before, ...play(before, { ...passageOf(next, before.passage), foul: before.passage.result !== "foul" && foul !== null }), moment: true, between: 0 };
}

function reveal(before: State): State {
  return { ...before, shown: upTo(before.latest, before.shown.moments.length + 1), revealed: true };
}

function tell(before: State, event: Event): State {
  if (typeof event === "object") return hear(before, event);
  const { latest } = before;
  switch (event) {
    case "next": return goOn(before);
    case "reveal": return reveal(before);
    // From a live match, whatever happens meanwhile is told after the break.
    case "pause": return { ...before, mode: "replay", paused: true, between: before.mode === "live" ? BETWEEN : before.between };
    case "resume": return { ...before, paused: false };
    case "restart": return {
      ...before, mode: "replay", paused: false, shown: upTo(latest, 0), passage: passageAt(latest, 0), before: null,
      count: before.count + 1, held: false, revealed: false, moment: false, step: 0, between: 1,
    };
    case "faster": return { ...before, speed: SPEEDS[(SPEEDS.findIndex((speed) => speed === before.speed) + 1) % SPEEDS.length]! };
    case "skip": return { ...goOn({ ...before, mode: "live", paused: false, shown: latest }), before: null, held: false };
  }
}

/** How fast the passages go: 0 during a break. */
export const rateOf = ({ mode, paused, speed, shown }: Story): number => (paused ? 0 : mode === "replay" ? speed : liveRate(shown));

/** Plays a match, live or again, one passage after another. */
export function useStory(match: Match): [Story, (order: Order) => void] {
  const [state, dispatch] = useReducer(tell, match, start);
  if (state.latest !== match) dispatch(match);

  const { passage, count, moment, mode, revealed } = state;
  const over = mode === "over";
  const lasts = moment ? BEATS.moment : BEATS.passage * stretchOf(passage);
  const rate = rateOf(state);
  /** How much of the passage has been played, in beats: breaks and changes of speed keep it. */
  const played = useRef({ count: -1, beats: 0 });
  useEffect(() => {
    if (played.current.count !== count) played.current = { count, beats: 0 };
    if (over || rate === 0) return;
    const { beats } = played.current;
    const since = Date.now();
    const at = (due: number, event: Event) => window.setTimeout(() => dispatch(event), Math.max(0, due - beats) * BEAT / rate);
    const timers = [at(lasts, "next")];
    if (moment && !revealed) timers.push(at(BEATS.result, "reveal"));
    return () => {
      timers.forEach(clearTimeout);
      played.current.beats = beats + (Date.now() - since) * rate / BEAT;
    };
  }, [count, lasts, moment, over, rate, revealed]);

  return [state, dispatch];
}
