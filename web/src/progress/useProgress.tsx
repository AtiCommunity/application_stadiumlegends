import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Progress } from "../../../server/src/api.ts";
import type { MessageKey } from "../i18n/index.ts";
import { call } from "../session/api.ts";
import { useSend } from "../useSend.ts";

/** Left to the server so that an activity is really over when we ask. */
const MARGIN_MS = 250;
const RETRY_MS = 10_000;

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
  failure: MessageKey | null;
}

const ProgressContext = createContext<ProgressValue | null>(null);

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

  // Wakes up at the next thing to happen: the end of the activity, otherwise the new day.
  useEffect(() => {
    if (typeof known === "string") return;
    const { progress: { activity, nextDayAt }, ahead } = known;
    const due = Date.parse(activity?.endsAt ?? nextDayAt) - ahead + MARGIN_MS;
    let timer: number | undefined;
    let asking = false;

    const check = async () => {
      if (asking) return;
      clearTimeout(timer);
      const wait = due - Date.now();
      if (wait > 0) {
        timer = window.setTimeout(check, wait);
        return;
      }
      asking = true;
      try {
        await (activity ? ask("POST", "/api/progress/collect") : ask("GET", "/api/progress"));
      } catch {
        timer = window.setTimeout(check, RETRY_MS);
      } finally {
        asking = false;
      }
    };
    void check();

    // Timers stop while a phone sleeps.
    const wake = () => {
      if (document.visibilityState === "visible") void check();
    };
    document.addEventListener("visibilitychange", wake);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [known, ask]);

  const value = useMemo<ProgressValue>(() => {
    const start = async (path: string, body: object) => {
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
    };
  }, [known, refresh, failure, send, ask]);

  return <ProgressContext value={value}>{children}</ProgressContext>;
}

export function useProgress(): ProgressValue {
  const value = useContext(ProgressContext);
  if (!value) throw new Error("useProgress needs a ProgressProvider");
  return value;
}
