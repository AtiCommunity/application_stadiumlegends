import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Progress } from "../../../server/src/api.ts";
import type { MessageKey } from "../i18n/index.ts";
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
  startJob(job: string): Promise<void>;
  startTraining(skill: string): Promise<void>;
  seePhysio(): Promise<void>;
  failure: MessageKey | null;
}

const ProgressContext = createContext<ProgressValue | null>(null);

/** The server needs a moment to have every match kicked off. */
const KICK_OFF_MS = 5000;

const receive = (progress: Progress): Known => ({ progress, ahead: Date.parse(progress.now) - Date.now() });

/** Keeps the player's progress up to date: collects what is finished and starts the new day. */
export function ProgressProvider({ children }: { children: ReactNode }) {
  const [known, setKnown] = useState<ProgressValue["known"]>("loading");
  const { send, failure } = useSend();

  const ask = useCallback(async (method: "GET" | "POST", path: string, body?: object) => {
    setKnown(receive(await call<Progress>(method, path, body)));
  }, []);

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

  // Wakes up at the next thing to happen: the end of the activity or of the match, otherwise the next kick-off or the new day.
  const progress = typeof known === "object" ? known.progress : null;
  const ends = [progress?.activity?.endsAt, progress?.match?.settled === false ? progress.match.endsAt : undefined].filter((end) => end !== undefined);
  const collecting = ends.length > 0;
  const due = typeof known === "object"
    ? Math.min(...(collecting ? ends.map((end) => Date.parse(end)) : [Date.parse(known.progress.nextDayAt), Date.parse(known.progress.nextMatch.at) + KICK_OFF_MS])) - known.ahead
    : null;
  const wake = useCallback(
    () => (collecting ? ask("POST", "/api/progress/collect") : ask("GET", "/api/progress")),
    [collecting, ask],
  );
  useWake(known, due, wake);

  const value = useMemo<ProgressValue>(() => {
    const start = async (path: string, body?: object) => {
      // A refusal means that this screen was out of date.
      if (!await send(() => ask("POST", path, body))) await refresh();
    };
    return {
      known,
      refresh,
      accept: (progress) => setKnown(receive(progress)),
      failure,
      startJob: (job) => start("/api/jobs", { job }),
      startTraining: (skill) => start("/api/training", { skill }),
      seePhysio: () => start("/api/physio"),
    };
  }, [known, refresh, failure, send, ask]);

  return <ProgressContext value={value}>{children}</ProgressContext>;
}

export function useProgress(): ProgressValue {
  const value = useContext(ProgressContext);
  if (!value) throw new Error("useProgress needs a ProgressProvider");
  return value;
}
