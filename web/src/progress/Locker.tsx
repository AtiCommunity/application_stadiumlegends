/** What the player owns: to wear, to take off, to sell. In the dressing room, and above the shop. */
import { useState, type ReactNode } from "react";
import type { Player, Progress, Shop } from "../../../server/src/api.ts";
import { ITEMS } from "../../../server/src/content/items.ts";
import { resalePrice, SLOTS } from "../../../server/src/game/gear.ts";
import { Confirmation } from "../account/Confirmation.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { Action } from "./Action.tsx";
import { Shelves } from "./Shelves.tsx";
import type { useShop } from "./useShop.ts";

const isWorn = (owned: Shop["owned"], item: string) => owned.some((one) => one.item === item && one.worn);

interface LockerProps {
  owned: Shop["owned"];
  player: Player;
  progress: Progress;
  deal: ReturnType<typeof useShop>["deal"];
  sending: boolean;
  /** Shown when nothing is owned. */
  empty: ReactNode;
}

export function Locker({ owned, player, progress, deal, sending, empty }: LockerProps) {
  const { t } = useLocale();
  const [selling, setSelling] = useState<string | null>(null);

  const sell = async (item: string) => {
    await deal("sell", { item });
    setSelling(null);
  };

  return (
    <>
      {owned.length === 0 && empty}
      <Shelves
        items={SLOTS.flatMap((slot) => owned.map(({ item }) => item).filter((item) => ITEMS[item]!.slot === slot))}
        label={t("wardrobe.gear")}
        player={player}
        progress={progress}
        tag={(item) => (isWorn(owned, item) ? "✓" : null)}
      >
        {(item, about) => {
          const price = resalePrice(ITEMS[item]!);
          const worn = isWorn(owned, item);
          return selling === item ? (
            <Confirmation
              title={t("wardrobe.undress.title")}
              confirm={t("wardrobe.undress")}
              sending={sending}
              onConfirm={() => void sell(item)}
              onCancel={() => setSelling(null)}
            >
              <p>{t("wardrobe.undress.text")}</p>
            </Confirmation>
          ) : (
            <div className="actions">
              {price !== null && (
                <Action about={about} plain busy={sending} onPress={() => (worn ? setSelling(item) : void sell(item))}>
                  {t("item.sell", { coins: price })}
                </Action>
              )}
              <Action about={about} busy={sending} onPress={() => void deal("wear", { item, worn: !worn })}>
                {t(worn ? "item.remove" : "item.wear")}
              </Action>
            </div>
          );
        }}
      </Shelves>
    </>
  );
}
