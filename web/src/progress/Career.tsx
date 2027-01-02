/** What a player did in all their matches. */
import type { CareerRecord } from "../../../server/src/api.ts";
import { useLocale } from "../i18n/useLocale.tsx";

/** The same for every position: anybody may score, and anybody may stop an attack. Read line by line. */
const FIGURES = ["played", "won", "drawn", "lost", "goals", "shots", "passes", "dribbles", "blocks", "duelsWon", "saves", "cleanSheets"] as const;

export function Career({ record }: { record: CareerRecord }) {
  const { t, locale } = useLocale();
  const number = new Intl.NumberFormat(locale);
  const figures = { played: record.won + record.drawn + record.lost, ...record };
  return (
    <dl className="career">
      {FIGURES.map((figure) => <div key={figure}><dt>{t(`career.${figure}`)}</dt><dd>{number.format(figures[figure])}</dd></div>)}
    </dl>
  );
}
