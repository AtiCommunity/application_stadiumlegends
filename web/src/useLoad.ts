import { useCallback, useEffect, useState } from "react";
import { ApiError, call } from "./session/api.ts";

/** What the server answers at this address. Asked again when the address changes, or with `load`. */
export function useLoad<T extends object>(path: string) {
  const [answer, setAnswer] = useState<{ path: string; data: T | "missing" | "unreachable" } | null>(null);
  const load = useCallback(async () => {
    let data: T | "missing" | "unreachable";
    try {
      data = await call<T>("GET", path);
    } catch (error) {
      data = error instanceof ApiError && error.code === "not_found" ? "missing" : "unreachable";
    }
    setAnswer({ path, data });
  }, [path]);
  useEffect(() => {
    void load();
  }, [load]);
  // The answer of the address before is out of date.
  return { data: answer?.path === path ? answer.data : "loading" as const, load };
}
