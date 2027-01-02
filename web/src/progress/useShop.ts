import { useCallback, useEffect, useState } from "react";
import type { Shop, ShopAnswer } from "../../../server/src/api.ts";
import { FOODS } from "../../../server/src/content/foods.ts";
import { ITEMS } from "../../../server/src/content/items.ts";
import { outfitOf } from "../../../server/src/game/gear.ts";
import { call } from "../session/api.ts";
import { usePlayer } from "../session/usePlayer.tsx";
import { useSend } from "../useSend.ts";
import { useWake } from "../useWake.ts";
import { useProgress } from "./useProgress.tsx";

type Deal = ["buy" | "sell", { item: string }] | ["wear", { item: string; worn: boolean }] | ["eat", { food: string }] | ["renew", { counter: "gear" | "snacks" }];

/** This page may be older than the server: what it cannot draw is left out. */
const known = ({ items, renewsAt, freeRenewal, legendary, owned, snacks, drinks, eaten }: Shop): Shop => ({
  items: items.filter((id) => id === null || Object.hasOwn(ITEMS, id)),
  renewsAt,
  freeRenewal,
  legendary,
  owned: owned.filter(({ item }) => Object.hasOwn(ITEMS, item)),
  snacks: { ...snacks, items: snacks.items.filter((id) => id === null || Object.hasOwn(FOODS, id)) },
  drinks: drinks.filter(({ id }) => Object.hasOwn(FOODS, id)),
  eaten,
});

/** The shop and the wardrobe, for the screens that show them. */
export function useShop() {
  const [shop, setShop] = useState<Shop | "loading" | "unreachable">("loading");
  const { known: progress, accept, refresh } = useProgress();
  const { dress } = usePlayer();
  const { send, sending, failure } = useSend();
  const day = typeof progress === "object" ? progress.progress.nextDayAt : null;
  const level = typeof progress === "object" ? progress.progress.popularity.level : null;

  const load = useCallback(async () => {
    try {
      setShop(known(await call<Shop>("GET", "/api/shop")));
    } catch {
      setShop((before) => (typeof before === "object" ? before : "unreachable"));
    }
  }, []);

  // Once the day is known, then again every new day and every new popularity level.
  useEffect(() => {
    if (day !== null) void load();
  }, [day, level, load]);

  // A page left open sees the new items and snacks arrive.
  useWake(shop, typeof shop === "object" && typeof progress === "object" ? Math.min(Date.parse(shop.renewsAt), Date.parse(shop.snacks.renewsAt)) - progress.ahead : null, load);

  /** Answers true when the server agreed. */
  const deal = async (...[action, body]: Deal): Promise<boolean> => {
    const agreed = await send(async () => {
      const answer = await call<ShopAnswer>("POST", `/api/shop/${action}`, body);
      const after = known(answer.shop);
      setShop(after);
      accept(answer.progress);
      dress(outfitOf(after.owned.filter(({ worn }) => worn).map(({ item }) => item)));
    });
    // A refusal means that this screen was out of date.
    if (!agreed) await Promise.all([load(), refresh()]);
    return agreed;
  };

  return { shop, load, deal, sending, failure };
}
