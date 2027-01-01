/** The legendary item of the week, on its own pedestal. Paid in stars and never taken back, so buying it asks twice. */
import { useState } from "react";
import type { Player, Progress, Shop } from "../../../server/src/api.ts";
import { ITEMS } from "../../../server/src/content/items.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { Confirmation } from "../account/Confirmation.tsx";
import { ItemDrawing } from "../character/ItemDrawing.tsx";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Action } from "./Action.tsx";
import { ItemCard } from "./ItemCard.tsx";

interface LegendaryProps {
  shop: Shop;
  player: Player;
  progress: Progress;
  sending: boolean;
  /** Worn in the picture only. */
  tried: boolean;
  onTry(item: string): void;
  onWear(item: string): void;
  onBuy(item: string): Promise<unknown>;
}

export function Legendary({ shop, player, progress, sending, tried, onTry, onWear, onBuy }: LegendaryProps) {
  const { t, locale } = useLocale();
  const [asking, setAsking] = useState(false);
  const { item, until } = shop.legendary;
  const stars = SETTINGS.gear.legendaryStars;
  // This page may be older than the server.
  if (!Object.hasOwn(ITEMS, item)) return null;
  const { level } = ITEMS[item]!;
  const own = shop.owned.find((candidate) => candidate.item === item);
  const name = t(`item.${item}` as MessageKey);
  const missing = stars - progress.stars;
  const obstacle = level > progress.popularity.level ? t("legendary.level", { level })
    : missing > 0 ? t(missing > 1 ? "legendary.short" : "legendary.short.one", { stars: missing }) : null;
  const buy = async () => {
    await onBuy(item);
    setAsking(false);
  };
  return (
    <section className="legendary-week" aria-labelledby="legendary">
      <h2 id="legendary">{t("legendary.title")}</h2>
      <p className="hint">{t("legendary.until", { time: new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }).format(new Date(until)) })}</p>
      <div className="pedestal">
        <ItemDrawing item={item} />
        <ItemCard item={item} player={player} progress={progress} facts={own ? [] : [t("legendary.price", { stars })]}>
          {(about) => {
            if (own) return !own.worn && <Action about={about} busy={sending} onPress={() => onWear(item)}>{t("item.wear")}</Action>;
            if (asking) {
              return (
                <Confirmation title={t("legendary.confirm")} confirm={t("legendary.confirm.yes", { stars })} sending={sending} onConfirm={() => void buy()} onCancel={() => setAsking(false)}>
                  <p>{t("legendary.confirm.text", { item: name })}</p>
                </Confirmation>
              );
            }
            return (
              <div className="actions">
                <Action about={about} plain pressed={tried} onPress={() => onTry(item)}>{t("item.try")}</Action>
                <Action about={about} busy={sending} obstacle={obstacle} onPress={() => setAsking(true)}>{t("item.buy")}</Action>
              </div>
            );
          }}
        </ItemCard>
      </div>
    </section>
  );
}
