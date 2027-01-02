import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { DailyReward, Progress, Reward, Trophy } from "../../../server/src/api.ts";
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
  /** What has just been finished, until the player closes it or leaves the screen that told it. */
  reward: Reward | null;
  /** Told on this screen: the others will not repeat it. */
  seeReward(path: string): void;
  closeReward(): void;
  /** No screen has told it yet. */
  untold: boolean;
  /** The gift of the day, until the player has seen it. */
  daily: DailyReward | null;
  closeDaily(): void;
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

/** Keeps the player's progress up to date: collects what is finished and starts the new day. */
export function ProgressProvider({ children }: { children: ReactNode }) {
  const [known, setKnown] = useState<ProgressValue["known"]>("loading");
  const [reward, setReward] = useState<Reward | null>(null);
  const [toldOn, setToldOn] = useState<string | null>(null);
  const path = usePath();
  const [daily, setDaily] = useState<DailyReward | null>(null);
  const [trophies, setTrophies] = useState<Trophy[]>([]);
  const { send, failure } = useSend();

  const receiveNews = useCallback((progress: Progress) => {
    setKnown(receive(progress));
    // Later answers no longer have them.
    if (progress.reward) {
      setReward(progress.reward);
      setToldOn(null);
    }
    if (progress.daily) setDaily(progress.daily);
    if (progress.trophies.length > 0) setTrophies(progress.trophies);
  }, []);

  useEffect(() => {
    if (toldOn !== null && toldOn !== path) {
      setReward(null);
      setToldOn(null);
    }
  }, [toldOn, path]);

  const ask = useCallback(async (method: "GET" | "POST", path: string, body?: object) => {
    receiveNews(await call<Progress>(method, path, body));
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
  const ends = [progress?.activity?.endsAt, progress?.match?.settled === false ? progress.match.endsAt : undefined].filter((end) => end !== undefined);
  const collecting = ends.length > 0;
  const waiting = progress?.waiting === true;
  const due = typeof known === "object"
    ? waiting ? 0 : Math.min(...(collecting ? ends.map((end) => Date.parse(end)) : [known.progress.nextDayAt, known.progress.nextEnergyAt].filter((time) => time !== null).map((time) => Date.parse(time)).concat(Date.parse(known.progress.nextMatch.at) + KICK_OFF_MS))) - known.ahead
    : null;
  const wake = useCallback(
    () => (waiting ? ask("POST", "/api/progress/visit") : collecting ? ask("POST", "/api/progress/collect") : ask("GET", "/api/progress")),
    [waiting, collecting, ask],
  );
  useWake(known, due, wake);

  const value = useMemo<ProgressValue>(() => {
    const start = async (path: string, body?: object) => {
      setReward(null);
      // A refusal means that this screen was out of date.
      if (!await send(() => ask("POST", path, body))) await refresh();
    };
    return {
      known,
      refresh,
      accept: receiveNews,
      reward,
      seeReward: (screen) => setToldOn((before) => before ?? screen),
      closeReward: () => setReward(null),
      untold: reward !== null && toldOn === null,
      daily,
      closeDaily: () => setDaily(null),
      trophies,
      closeTrophies: () => setTrophies([]),
      failure,
      startJob: (job, hours) => start("/api/jobs", { job, hours }),
      startTraining: (skill) => start("/api/training", { skill }),
      cancel: () => start("/api/progress/cancel"),
      seePhysio: () => start("/api/physio"),
    };
  }, [known, refresh, receiveNews, reward, toldOn, daily, trophies, failure, send, ask]);

  return <ProgressContext value={value}>{children}</ProgressContext>;
}

export function useProgress(): ProgressValue {
  const value = useContext(ProgressContext);
  if (!value) throw new Error("useProgress needs a ProgressProvider");
  return value;
}
