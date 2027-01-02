/** What the player owns: to wear, to take off, to sell. In the window of the locker. */
import { useState, type MouseEvent, type ReactNode } from "react";
import type { Player, Progress, Shop } from "../../../server/src/api.ts";
import { itemOf, resalePrice, type Slot, SLOTS } from "../../../server/src/game/gear.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { Confirmation } from "../account/Confirmation.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { SLOT_ICONS } from "../icons.tsx";
import { usePhone } from "../usePhone.ts";
import { Action } from "./Action.tsx";
import { itemName } from "./names.ts";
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

  /** On a phone, a full locker is a long way down: one sort of gear at a time. */
  const [sort, setSort] = useState<Slot | null>(null);
  const phone = usePhone();
  const sorts = SLOTS.filter((slot) => owned.some(({ item }) => itemOf(item)!.slot === slot));
  const open = phone && sort && sorts.includes(sort) ? [sort] : SLOTS;

  /** From the first of them, wherever the last ones had been scrolled to. */
  const show = (slot: Slot | null) => ({ currentTarget }: MouseEvent) => {
    setSort(slot);
    currentTarget.closest(".panel")?.scrollIntoView?.();
  };

  const sell = async (item: string) => {
    await deal("sell", { item });
    setSelling(null);
  };

  return (
    <>
      {owned.length === 0 && empty}
      {phone && sorts.length > 1 && (
        <div className="sorts" role="group" aria-label={t("wardrobe.gear")}>
          <button type="button" aria-pressed={open.length > 1} onClick={show(null)}>{t("wardrobe.all")}</button>
          {sorts.map((slot) => <button key={slot} type="button" aria-pressed={open.length === 1 && sort === slot} onClick={show(slot)}>{SLOT_ICONS[slot]}{t(`slot.${slot}`)}</button>)}
        </div>
      )}
      <Shelves
        items={open.flatMap((slot) => owned.map(({ item }) => item).filter((item) => itemOf(item)!.slot === slot))}
        label={t("wardrobe.gear")}
        player={player}
        progress={progress}
        tag={(item) => (isWorn(owned, item) ? "✓" : null)}
      >
        {(item, about) => {
          const own = itemOf(item)!;
          const coins = resalePrice(own);
          const legendary = own.rarity === "legendary";
          const worn = isWorn(owned, item);
          return selling === item ? (
            <Confirmation
              title={t(legendary ? "legendary.sell" : "wardrobe.undress.title")}
              confirm={t(legendary ? "legendary.sell.yes" : "wardrobe.undress")}
              sending={sending}
              onConfirm={() => void sell(item)}
              onCancel={() => setSelling(null)}
            >
              <p>{legendary ? t("legendary.sell.text", { item: itemName(t, item), coins, stars: SETTINGS.gear.legendaryStars }) : t("wardrobe.undress.text")}</p>
            </Confirmation>
          ) : (
            <div className="actions">
              <Action about={about} plain busy={sending} onPress={() => (worn || legendary ? setSelling(item) : void sell(item))}>
                {t("item.sell", { coins })}
              </Action>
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
