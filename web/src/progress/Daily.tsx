/** The gift of the day, in its week. It is already given: this only shows it. */
import type { ReactNode } from "react";
import type { DailyReward } from "../../../server/src/api.ts";
import { dailyGift, STREAK, type DailyGift } from "../../../server/src/game/daily.ts";
import { Ink, INK, Shape } from "../character/ink.tsx";
import type { MessageKey } from "../i18n/index.ts";
import { foodName } from "./names.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { CoinIcon, StarIcon } from "../icons.tsx";

/** A plate under its silver cover: nobody knows what is inside. */
const Meal = () => (
  <svg viewBox="-32 -32 64 64" aria-hidden="true">
    <Shape d="M-25 12Q-25-17 0-17Q25-17 25 12Z" fill="#dfe5ee" shade="M8-20L30-20L30 16L-10 16Q14 8 8-20Z" />
    <Shape d="M-30 12L30 12L24 21L-24 21Z" fill="#ff5a4d" />
    <circle cy="-21" r="4.5" fill="#ffcf33" stroke={INK} strokeWidth="4" />
    <Ink strokes={[[-16, 2, -13, -6, -6, -9]]} width={3} />
  </svg>
);

const ICONS: Record<DailyGift["kind"], ReactNode> = { coins: <CoinIcon />, stars: <StarIcon />, food: <Meal /> };
const WEEK = Array.from({ length: STREAK }, (_, index) => dailyGift(index + 1));

export function Daily({ daily, onClose }: { daily: DailyReward; onClose(): void }) {
  const { t } = useLocale();
  const amount = (gift: DailyGift) =>
    gift.kind === "food" ? t("daily.food") : gift.kind === "coins" ? t("daily.coins", { amount: gift.amount }) : t(gift.amount > 1 ? "daily.stars" : "daily.star", { amount: gift.amount });
  return (
    <section className="daily" aria-labelledby="daily">
      <h2 id="daily">{t("daily.title")}</h2>
      <ol>
        {WEEK.map((gift, index) => {
          const day = index + 1;
          const key = day < daily.day ? "daily.received" : day === daily.day ? "daily.today" : "daily.later";
          return (
            <li key={day} className={gift.kind} data-received={day < daily.day || undefined} aria-current={day === daily.day || undefined}>
              <span className="unseen">{t(key, { day, gift: amount(gift) })}</span>
              {ICONS[gift.kind]}
              {gift.kind !== "food" && <b aria-hidden="true" data-amount={gift.amount} />}
            </li>
          );
        })}
      </ol>
      <p role="status">{daily.food ? t("daily.eaten", { food: foodName(t, daily.food) }) : t("daily.yours", { gift: amount(WEEK[daily.day - 1]!) })}</p>
      <button type="button" className="button" onClick={onClose}>{t("daily.close")}</button>
    </section>
  );
}
