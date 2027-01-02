/** What a button of the bar calls the player for, as in the original game. */
import { useEffect, useState } from "react";
import type { Progress } from "../../server/src/api.ts";

const STORAGE_KEY = "match";

// Local storage throws when the browser blocks it: the match is then new again after a reload.
function readSeen(): number {
  try {
    return Number(localStorage.getItem(STORAGE_KEY));
  } catch {
    return 0;
  }
}

/** Whether the last match is over, and its player has not been back to the notebook since. */
export function useNewMatch(match: Progress["match"], path: string): boolean {
  const [seen, setSeen] = useState(readSeen);
  const over = match?.settled ? match.id : null;
  const there = path === "/" || path.startsWith("/match/");
  useEffect(() => {
    if (over === null || !there) return;
    setSeen(over);
    try {
      localStorage.setItem(STORAGE_KEY, String(over));
    } catch {
      // Kept until the page closes.
    }
  }, [over, there]);
  return over !== null && !there && over !== seen;
}
