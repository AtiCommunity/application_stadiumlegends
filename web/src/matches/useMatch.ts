import { useCallback, useEffect, useState } from "react";
import type { Match } from "../../../server/src/api.ts";
import { ApiError, call } from "../session/api.ts";
import { useWake } from "../useWake.ts";

interface Known {
  match: Match;
  /** What to add to the clock of the device to get the server's. */
  ahead: number;
}

/** Follows a match, by its number or "latest": asks again each time something new has happened. */
export function useMatch(id: string): { match: Match | "loading" | "unreachable" | "missing"; refresh(): Promise<void> } {
  const [known, setKnown] = useState<Known | "loading" | "unreachable" | "missing">("loading");

  const ask = useCallback(async () => {
    const match = await call<Match | null>("GET", `/api/matches/${id}`);
    setKnown(match ? { match, ahead: Date.parse(match.now) - Date.now() } : "missing");
  }, [id]);

  const refresh = useCallback(async () => {
    try {
      await ask();
    } catch (error) {
      setKnown(error instanceof ApiError && error.code === "not_found" ? "missing" : "unreachable");
    }
  }, [ask]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const nextAt = typeof known === "object" ? known.match.nextAt : null;
  useWake(known, typeof known === "object" && nextAt ? Date.parse(nextAt) - known.ahead : null, ask);

  return { match: typeof known === "object" ? known.match : known, refresh };
}
