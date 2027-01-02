import type { Club } from "../../../server/src/api.ts";
import { useLocale } from "../i18n/useLocale.tsx";

/** What happened in the club, below its ground: who paid for what. */
export function Log({ club, movements }: { club: Club; movements: NonNullable<Club["inside"]>["movements"] }) {
  const { t } = useLocale();
  if (movements.length === 0) return null;
  return (
    <section className="log" aria-labelledby="log">
      <h2 id="log" className="unseen">{t("club.log")}</h2>
      <ul tabIndex={0} aria-labelledby="log">
        {movements.map(({ nickname, amount, reason }, index) => {
          const values = { name: nickname ?? t(club.game === null ? "money.nobody" : "role.president"), coins: Math.abs(amount) };
          return <li key={index}>{reason === "donation" ? t("money.donation", values) : t("money.spent", { ...values, upgrade: t(`upgrade.${reason}`) })}</li>;
        })}
      </ul>
    </section>
  );
}
