/** What a player did in all their matches. */
import type { CareerRecord } from "../../../server/src/api.ts";
import type { Position } from "../../../server/src/look.ts";
import { useLocale } from "../i18n/useLocale.tsx";

/** What each position is judged on. */
const FIGURES = {
  goalkeeper: ["saves", "cleanSheets"],
  defender: ["blocks", "cleanSheets"],
  midfielder: ["goals", "shots"],
  forward: ["goals", "shots"],
} as const satisfies Record<Position, (keyof CareerRecord)[]>;

export function Career({ record, position }: { record: CareerRecord; position: Position }) {
  const { t, locale } = useLocale();
  const number = new Intl.NumberFormat(locale);
  const figures = { played: record.won + record.drawn + record.lost, ...record };
  return (
    <section aria-label={t("career.title")}>
      <dl className="career">
        {(["played", "won", "drawn", "lost", ...FIGURES[position]] as const).map((figure) => (
          <div key={figure}><dt>{t(`career.${figure}`)}</dt><dd>{number.format(figures[figure])}</dd></div>
        ))}
      </dl>
    </section>
  );
}
