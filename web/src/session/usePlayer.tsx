import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { ClubCard, Me, NewPlayer, Player, PlayerChanges } from "../../../server/src/api.ts";
import type { Outfit } from "../../../server/src/game/gear.ts";
import { navigate } from "../navigation.tsx";
import { ApiError, call, SUSPENDED } from "./api.ts";

interface PlayerValue {
  me: Me | "loading" | "unreachable";
  /** Asks the server again who plays on this browser. */
  refresh(): Promise<void>;
  create(player: NewPlayer): Promise<void>;
  update(changes: PlayerChanges): Promise<void>;
  /** The gear worn, as the server just said. */
  dress(outfit: Outfit): void;
  /** The club they belong to, as the server just said. */
  enter(club: ClubCard): void;
}

const PlayerContext = createContext<PlayerValue | null>(null);

export function PlayerProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<PlayerValue["me"]>("loading");

  const refresh = useCallback(async () => {
    try {
      setMe(await call<Me>("GET", "/api/me"));
    } catch {
      setMe("unreachable");
    }
  }, []);

  useEffect(() => {
    void refresh();
    const ask = () => void refresh();
    window.addEventListener(SUSPENDED, ask);
    return () => window.removeEventListener(SUSPENDED, ask);
  }, [refresh]);

  const enter = useCallback(({ id, game, side, name, crest, shirt, members, open, league }: ClubCard) => {
    const club = { id, game, side, name, crest, ...(shirt && { shirt }), members, open, league };
    setMe((before) => (typeof before === "string" || !before.player ? before : { ...before, player: { ...before.player, club } }));
  }, []);

  const value = useMemo<PlayerValue>(() => ({
    me,
    refresh,
    enter,
    create: async (player) => {
      try {
        const created = await call<Player>("POST", "/api/player", player);
        setMe((before) => ({ ...(typeof before === "string" ? {} : before), player: created, account: "guest" }));
        navigate("/hired");
      } catch (error) {
        // Created from another tab, or the first answer was lost on the way.
        if (!(error instanceof ApiError) || error.code !== "player_exists") throw error;
        await refresh();
      }
    },
    update: async (changes) => {
      const player = await call<Player>("PATCH", "/api/player", changes);
      setMe((before) => (typeof before === "string" ? before : { ...before, player }));
    },
    dress: (outfit) =>
      setMe((before) => (typeof before === "string" || !before.player ? before : { ...before, player: { ...before.player, outfit } })),
  }), [me, refresh, enter]);

  return <PlayerContext value={value}>{children}</PlayerContext>;
}

export function usePlayer(): PlayerValue {
  const value = useContext(PlayerContext);
  if (!value) throw new Error("usePlayer needs a PlayerProvider");
  return value;
}
