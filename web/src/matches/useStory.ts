import { useEffect, useState } from "react";
import type { Match } from "../../../server/src/api.ts";
import { BEATS, beatOf, passageAt, passageOf, type Passage, type Who } from "./passages.ts";

export interface Story {
  /** The match as the rest of the screen may tell it: a moment stays out of it until its duel is over. */
  shown: Match;
  passage: Passage;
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
}

const same = (one: Who | null, other: Who) => one !== null && one.side === other.side && one.place === other.place;

function start(match: Match): State {
  const step = Math.max(0, Math.floor((Date.parse(match.now) - Date.parse(match.kickOff)) / beatOf(match) / BEATS.passage));
  return { latest: match, shown: match, passage: passageAt(match.id, step), count: 0, held: false, revealed: false, moment: false, step };
}

function next(before: State, passage: Passage): Pick<State, "passage" | "count" | "held" | "revealed"> {
  const held = before.passage.result === "lost" && same(before.passage.rival, passage.carrier);
  return { passage, count: before.count + 1, held, revealed: false };
}

/** What the server has just said. */
function hear(before: State, match: Match): State {
  if (match.id !== before.latest.id) return { ...start(match), count: before.count + 1 };
  // After a long sleep, or once the match is over, there is nothing left to wait for.
  const live = match.moments.length === before.latest.moments.length + 1 && !match.end;
  if (!live) return { ...before, latest: match, shown: match, revealed: before.moment };
  return { ...before, ...next(before, passageOf(match.moments.at(-1)!)), latest: match, shown: before.latest, moment: true };
}

function goOn(before: State): State {
  const step = before.step + 1;
  return { ...before, ...next(before, passageAt(before.latest.id, step)), shown: before.latest, moment: false, step };
}

/** Plays a live match, one passage after another. */
export function useStory(match: Match): Story {
  const [state, setState] = useState(() => start(match));
  if (state.latest !== match) setState(hear(state, match));

  const { count, moment } = state;
  const beat = beatOf(match);
  const over = match.end !== null;
  useEffect(() => {
    if (over) return;
    const timers = [window.setTimeout(() => setState(goOn), beat * (moment ? BEATS.moment : BEATS.passage))];
    if (moment) timers.push(window.setTimeout(() => setState((before) => ({ ...before, shown: before.latest, revealed: true })), beat * BEATS.result));
    return () => timers.forEach(clearTimeout);
  }, [count, moment, beat, over]);

  return state;
}
