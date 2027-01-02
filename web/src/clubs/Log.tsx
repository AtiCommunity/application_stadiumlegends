import type { Club } from "../../../server/src/api.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Countdown } from "../progress/Countdown.tsx";
import { useProgress } from "../progress/useProgress.tsx";

/** What happened in the club, below its ground: the next match, then who paid for what. */
export function Log({ club, movements }: { club: Club; movements: NonNullable<Club["inside"]>["movements"] }) {
  const { t } = useLocale();
  const { known } = useProgress();
  return (
    <section className="log" aria-labelledby="log">
      <h2 id="log" className="unseen">{t("club.log")}</h2>
      <ul tabIndex={0} aria-labelledby="log">
        {typeof known === "object" && (
          <li className="soon">{t("home.kickOff")} <Countdown end={known.progress.nextMatch.at} ahead={known.ahead} /></li>
        )}
        {movements.map(({ nickname, currency, amount, reason }, index) => {
          const inStars = currency === "stars";
          const values = { name: nickname ?? t(club.game === null ? "money.nobody" : "role.president"), [currency]: Math.abs(amount) };
          return <li key={index}>{reason === "donation" ? t(inStars ? "money.donation.stars" : "money.donation", values) : t(inStars ? "money.spent.stars" : "money.spent", { ...values, upgrade: t(`upgrade.${reason}`) })}</li>;
        })}
      </ul>
    </section>
  );
}
