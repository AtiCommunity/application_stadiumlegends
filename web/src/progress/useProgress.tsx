import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { DailyReward, Progress, Trophy } from "../../../server/src/api.ts";
import type { MessageKey } from "../i18n/index.ts";
import { usePath } from "../navigation.tsx";
import { call } from "../session/api.ts";
import { useSend } from "../useSend.ts";
import { useWake } from "../useWake.ts";

interface Known {
  progress: Progress;
  /** What to add to the clock of the device to get the server's. */
  ahead: number;
}

interface ProgressValue {
  known: Known | "loading" | "unreachable";
  refresh(): Promise<void>;
  /** Takes the progress that came with the answer of another request. */
  accept(progress: Progress): void;
  startJob(job: string, hours: number): Promise<void>;
  startTraining(skill: string): Promise<void>;
  /** Stops what is under way, without its reward. */
  cancel(): Promise<void>;
  seePhysio(): Promise<void>;
  /** Gives what waits at the end of an activity or of a visit to the physio. `landing`: what to show before the purse does. */
  collect(from: "activity" | "physio", landing: () => Promise<void>): Promise<void>;
  /** What the wheel gave, as long as the game stays open. */
  daily: DailyReward | null;
  /** What the last seasons brought, until the player has seen it. */
  trophies: Trophy[];
  closeTrophies(): void;
  failure: MessageKey | null;
}

const ProgressContext = createContext<ProgressValue | null>(null);

/** The server needs a moment to have every match kicked off. */
const KICK_OFF_MS = 5000;

/** How old what we know may be when the screen changes. */
const STALE_MS = 30_000;

const receive = (progress: Progress): Known => ({ progress, ahead: Date.parse(progress.now) - Date.now() });

/** Keeps the player's progress up to date: settles what is finished and starts the new day. */
export function ProgressProvider({ children }: { children: ReactNode }) {
  const [known, setKnown] = useState<ProgressValue["known"]>("loading");
  const path = usePath();
  const [daily, setDaily] = useState<DailyReward | null>(null);
  const [trophies, setTrophies] = useState<Trophy[]>([]);
  const { send, failure } = useSend();

  const receiveNews = useCallback((progress: Progress, known = receive(progress)) => {
    setKnown(known);
    // Later answers no longer have them.
    if (progress.daily) setDaily(progress.daily);
    if (progress.trophies.length > 0) setTrophies(progress.trophies);
  }, []);

  const ask = useCallback(async (method: "GET" | "POST", path: string, body?: object, landing?: () => Promise<void>) => {
    const progress = await call<Progress>(method, path, body);
    const known = receive(progress);
    await landing?.();
    receiveNews(progress, known);
  }, [receiveNews]);

  const refresh = useCallback(async () => {
    try {
      await ask("GET", "/api/progress");
    } catch {
      setKnown((before) => (typeof before === "object" ? before : "unreachable"));
    }
  }, [ask]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // What the others do is only known by asking: another screen is a good time to, not each time.
  const asked = useRef(0);
  useEffect(() => {
    asked.current = Date.now();
  }, [known]);
  useEffect(() => {
    if (asked.current > 0 && Date.now() - asked.current > STALE_MS) void refresh();
  }, [path, refresh]);

  // Wakes up at once for what is waiting, then at the next thing to happen: the end of the activity or of the match, otherwise the next kick-off, the next point of energy or the new day.
  const progress = typeof known === "object" ? known.progress : null;
  const ends = [progress?.activity?.gains === null ? progress.activity.endsAt : undefined, progress?.match?.settled === false ? progress.match.endsAt : undefined].filter((end) => end !== undefined);
  const settling = ends.length > 0;
  const waiting = progress?.waiting === true;
  const due = typeof known === "object"
    ? waiting ? 0 : Math.min(...(settling ? ends.map((end) => Date.parse(end)) : [known.progress.nextDayAt, known.progress.nextEnergyAt].filter((time) => time !== null).map((time) => Date.parse(time)).concat(known.progress.nextMatch ? Date.parse(known.progress.nextMatch.at) + KICK_OFF_MS : []))) - known.ahead
    : null;
  const wake = useCallback(
    () => (waiting ? ask("POST", "/api/progress/visit") : settling ? ask("POST", "/api/progress/settle") : ask("GET", "/api/progress")),
    [waiting, settling, ask],
  );
  useWake(known, due, wake);

  const value = useMemo<ProgressValue>(() => {
    const start = async (path: string, body?: object, landing?: () => Promise<void>) => {
      // A refusal means that this screen was out of date.
      if (!await send(() => ask("POST", path, body, landing))) await refresh();
    };
    return {
      known,
      refresh,
      accept: (progress) => receiveNews(progress),
      daily,
      trophies,
      closeTrophies: () => setTrophies([]),
      failure,
      startJob: (job, hours) => start("/api/jobs", { job, hours }),
      startTraining: (skill) => start("/api/training", { skill }),
      cancel: () => start("/api/progress/cancel"),
      seePhysio: () => start("/api/physio"),
      collect: (from, landing) => start(from === "physio" ? "/api/physio/collect" : "/api/progress/collect", undefined, landing),
    };
  }, [known, refresh, receiveNews, daily, trophies, failure, send, ask]);

  return <ProgressContext value={value}>{children}</ProgressContext>;
}

export function useProgress(): ProgressValue {
  const value = useContext(ProgressContext);
  if (!value) throw new Error("useProgress needs a ProgressProvider");
  return value;
}
