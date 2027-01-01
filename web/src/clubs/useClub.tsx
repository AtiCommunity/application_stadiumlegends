import { useCallback, useEffect, useState } from "react";
import type { Club } from "../../../server/src/api.ts";
import { ApiError, call } from "../session/api.ts";
import { usePlayer } from "../session/usePlayer.tsx";
import { useSend } from "../useSend.ts";

type Method = "POST" | "PUT" | "PATCH" | "DELETE";

/** What the parts of the screen need to change something. */
export interface Acting {
  act(method: Method, path: string, body?: object): Promise<boolean>;
  sending: boolean;
}

/** One club, as the server last described it. Every action answers the club to show next. */
export function useClub(id: number) {
  const { enter } = usePlayer();
  const { send, sending, failure } = useSend();
  const [club, setClub] = useState<Club | "loading" | "unreachable" | "gone">("loading");

  const accept = useCallback((next: Club) => {
    setClub(next);
    if (next.you) enter(next);
  }, [enter]);

  const load = useCallback(async () => {
    try {
      accept(await call<Club>("GET", `/api/clubs/${id}`));
    } catch (error) {
      if (error instanceof ApiError && error.code === "not_found") setClub("gone");
      else setClub((before) => (typeof before === "object" && before.id === id ? before : "unreachable"));
    }
  }, [id, accept]);

  useEffect(() => {
    void load();
  }, [load]);

  /** Answers true when it is done. A refusal means that this screen was out of date. */
  const act = async (method: Method, path: string, body?: object): Promise<boolean> => {
    const done = await send(async () => accept(await call<Club>(method, path, body)));
    if (!done) await load();
    return done;
  };

  return { club, load, act, sending, failure };
}
