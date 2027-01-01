import { useEffect } from "react";

const RETRY_MS = 10_000;
/** Left to the server so that what we ask about is really over. */
const MARGIN_MS = 250;

/**
 * Calls `act` at the time `due`, on the clock of this device. Null: nothing to wait for.
 * A failure is tried again later. Every new `source`, the answer that gave `due`, starts another wait.
 */
export function useWake(source: unknown, due: number | null, act: () => Promise<void>): void {
  useEffect(() => {
    if (due === null) return;
    let timer: number | undefined;
    let acting = false;
    let gone = false;

    const check = async () => {
      if (acting) return;
      clearTimeout(timer);
      const wait = due + MARGIN_MS - Date.now();
      if (wait > 0) {
        timer = window.setTimeout(check, wait);
        return;
      }
      acting = true;
      try {
        await act();
      } catch {
        if (!gone) timer = window.setTimeout(check, RETRY_MS);
      } finally {
        acting = false;
      }
    };
    void check();

    // Timers stop while a phone sleeps.
    const wake = () => {
      if (document.visibilityState === "visible") void check();
    };
    document.addEventListener("visibilitychange", wake);
    return () => {
      gone = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [source, due, act]);
}
