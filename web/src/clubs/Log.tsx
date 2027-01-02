import type { Club } from "../../../server/src/api.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { useWhen } from "../useWhen.ts";

/** What happened in the club, below its ground: who paid for what. */
export function Log({ club, movements }: { club: Club; movements: NonNullable<Club["inside"]>["movements"] }) {
  const { t } = useLocale();
  const when = useWhen();
  if (movements.length === 0) return null;
  return (
    <section className="log" aria-labelledby="log">
      <h2 id="log" className="unseen">{t("club.log")}</h2>
      <ul tabIndex={0} aria-labelledby="log">
        {movements.map(({ nickname, currency, amount, reason, at }, index) => {
          const inStars = currency === "stars";
          const values = { name: nickname ?? t(club.game === null ? "money.nobody" : "role.president"), [currency]: Math.abs(amount) };
          return <li key={index}><time dateTime={at}>{when(at)}</time> {reason === "donation" ? t(inStars ? "money.donation.stars" : "money.donation", values) : t(inStars ? "money.spent.stars" : "money.spent", { ...values, upgrade: t(`upgrade.${reason}`) })}</li>;
        })}
      </ul>
    </section>
  );
}
