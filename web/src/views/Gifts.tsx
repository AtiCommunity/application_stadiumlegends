/** The gifts of the day: the week, and a wheel to spin once a day. */
import { useEffect, useRef, useState } from "react";
import type { DailyReward, Progress } from "../../../server/src/api.ts";
import { CHANCES, dayStars, prizeCoins, STREAK, type Prize } from "../../../server/src/game/daily.ts";
import { foodOf } from "../../../server/src/game/food.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { FoodDrawing } from "../character/Food.tsx";
import { ItemDrawing } from "../character/ItemDrawing.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { CoinIcon, MegaphoneIcon, StarIcon } from "../icons.tsx";
import { Link } from "../navigation.tsx";
import { Countdown } from "../progress/Countdown.tsx";
import { foodName, itemName } from "../progress/names.ts";
import { OutOfReach } from "../progress/Status.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { PrizeIcon, turnTo, Wheel } from "../progress/Wheel.tsx";
import { Refusal } from "../Refusal.tsx";
import { call } from "../session/api.ts";
import { useSend } from "../useSend.ts";
import { useSwipe } from "../useSwipe.ts";
import { useTitle } from "../useTitle.ts";

const SPIN = { turns: 6, duration: 5000, easing: "cubic-bezier(0.15, 0.7, 0.1, 1)" };

/** Turns until it shows what the server drew. At once for who prefers still pictures. */
async function animate(disc: SVGSVGElement | null, from: number, to: number): Promise<void> {
  if (!disc?.animate || !matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
  const turning = disc.animate([{ transform: `rotate(${from}deg)` }, { transform: `rotate(${to + SPIN.turns * 360}deg)` }], { duration: SPIN.duration, easing: SPIN.easing });
  // Cancelled when the player leaves the screen.
  await turning.finished.catch(() => {});
}

export function Gifts() {
  const { t } = useLocale();
  const { known, accept, refresh, daily } = useProgress();
  const { send, sending, failure } = useSend();
  const disc = useRef<SVGSVGElement>(null);
  const [turn, setTurn] = useState(() => (daily ? turnTo(daily.part) : 0));
  /** Drawn, but not shown yet: the purse would tell before the wheel does. */
  const drawn = useRef<Progress | null>(null);
  useTitle(t("gifts.title"));
  const show = useRef(() => {});
  useEffect(() => {
    show.current = () => {
      if (drawn.current) accept(drawn.current);
      drawn.current = null;
    };
  });
  useEffect(() => () => show.current(), []);

  const spin = async () => {
    const done = await send(async () => {
      const progress = await call<Progress>("POST", "/api/daily/spin");
      drawn.current = progress;
      // Not always in the middle, nor so close to an edge that it could be doubted.
      const to = turnTo(progress.daily!.part, 0.2 + 0.6 * Math.random());
      setTurn(to);
      await animate(disc.current, turn, to);
      show.current();
    });
    // Another tab was first, or the day has changed.
    if (!done) await refresh();
  };

  const progress = typeof known === "object" ? known.progress : null;
  const ready = progress?.spin.ready === true;
  return (
    <main className="gifts">
      <h1>{t("gifts.title")}</h1>
      <p className="tagline">{t("gifts.text")}</p>
      {known === "unreachable" && <OutOfReach />}
      <Refusal failure={failure} />
      {progress && typeof known === "object" && (
        <>
          <Week day={progress.spin.day} ready={ready} />
          <Wheel disc={disc} turn={turn} />
          <section className="verdict" aria-label={t("gifts.title")}>
            <div role="status">
              {sending ? <p>{t("gifts.turning")}</p> : !ready && (daily ? <Won daily={daily} /> : <p>{t("gifts.done")}</p>)}
            </div>
            {ready || sending
              ? <button type="button" className="button big" aria-disabled={sending} onClick={() => void spin()}>{t("gifts.action")}</button>
              : <p className="soon">{t("gifts.next")} <Countdown end={progress.nextDayAt} ahead={known.ahead} /></p>}
          </section>
          <Chances level={progress.popularity.level} />
        </>
      )}
    </main>
  );
}

function useStars() {
  const { t } = useLocale();
  return (amount: number) => t(amount > 1 ? "daily.stars" : "daily.star", { amount });
}

function Week({ day: today, ready }: { day: number; ready: boolean }) {
  const { t } = useLocale();
  const stars = useStars();
  const { row } = useSwipe<HTMLOListElement>(String(today));
  return (
    <section className="week" aria-label={t("gifts.week")}>
      <ol ref={row}>
        {Array.from({ length: STREAK }, (_, index) => {
          const day = index + 1;
          const done = day < today || (day === today && !ready);
          const bonus = dayStars(day);
          const gift = bonus > 0 ? `${t("gifts.spin")} + ${stars(bonus)}` : t("gifts.spin");
          return (
            <li key={day} data-received={done || undefined} aria-current={day === today || undefined}>
              <span className="unseen">{t(done ? "gifts.received" : day === today ? "gifts.today" : "gifts.later", { day: t("gifts.day", { day }), gift })}</span>
              <span aria-hidden="true">{day}</span>
              <SmallWheel />
              {bonus > 0 && <b aria-hidden="true">+{bonus}<StarIcon /></b>}
            </li>
          );
        })}
      </ol>
      <p>{t("gifts.missed")}</p>
    </section>
  );
}

const SmallWheel = () => (
  <svg viewBox="-32 -32 64 64" aria-hidden="true">
    <circle r="26" fill="#ffcf33" stroke="#17110f" strokeWidth="5" />
    <path d="M0 0V-24A24 24 0 0 1 20.8-12ZM0 0L20.8 12A24 24 0 0 1 0 24ZM0 0L-20.8 12A24 24 0 0 1-20.8-12Z" fill="#e8413a" />
    <circle r="6" fill="#fff" stroke="#17110f" strokeWidth="4" />
  </svg>
);

function Won({ daily }: { daily: DailyReward }) {
  const { t } = useLocale();
  const stars = useStars();
  const { food, item, coins, popularity } = daily;
  const text = () => {
    if (item) return t("gifts.won.item", { item: itemName(t, item) });
    if (food) return foodOf(food)?.kind === "dish" ? t("gifts.won.dish", { food: foodName(t, food) }) : t("gifts.won.drink", { food: foodName(t, food), days: SETTINGS.food.drinks.days });
    return t("gifts.won", { gift: coins ? t("prize.coins", { amount: coins }) : popularity ? t("prize.popularity", { amount: popularity }) : stars(daily.stars ?? 0) });
  };
  return (
    <div className="won">
      {item ? <ItemDrawing item={item} /> : food ? <FoodDrawing food={food} /> : coins ? <CoinIcon /> : popularity ? <MegaphoneIcon /> : <StarIcon />}
      <p>
        {text()}
        {daily.bonus > 0 && <> {t("gifts.bonus", { bonus: stars(daily.bonus), day: daily.day })}</>}
        {item && <> <Link href="/wardrobe">{t("gifts.locker")}</Link></>}
      </p>
    </div>
  );
}

function Chances({ level }: { level: number }) {
  const { t } = useLocale();
  const stars = useStars();
  const name = (prize: Prize) => {
    switch (prize) {
      case "coins":
      case "purse": return t("prize.coins", { amount: prizeCoins(prize, level) });
      case "star": return stars(1);
      case "popularity": return t("prize.popularity", { amount: SETTINGS.daily.popularity });
      default: return t(`prize.${prize}`);
    }
  };
  return (
    <section className="chances" aria-labelledby="chances">
      <h2 id="chances">{t("gifts.chances")}</h2>
      <ul>
        {CHANCES.map(({ prize, chance }) => (
          <li key={prize}><PrizeIcon prize={prize} /> <span>{name(prize)}</span> <b>{t("gifts.chance", { chance })}</b></li>
        ))}
      </ul>
    </section>
  );
}
