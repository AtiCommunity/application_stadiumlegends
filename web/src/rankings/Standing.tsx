import type { PlayerStanding } from "../../../server/src/api.ts";
import { useLocale } from "../i18n/useLocale.tsx";

/** How the rank moved since the day started. */
export function Change({ change }: { change: number | null }) {
  const { t } = useLocale();
  if (change === null) return null;
  const key = change > 0 ? "rank.up" : change < 0 ? "rank.down" : "rank.same";
  return <small className={`change ${change > 0 ? "up" : change < 0 ? "down" : ""}`}>{t(key, { count: Math.abs(change) })}</small>;
}

/** Who is just ahead, and what it takes to pass them. */
export function Rival({ rival }: { rival: PlayerStanding["rival"] }) {
  const { t, locale } = useLocale();
  if (!rival) return <>{t("rival.none")}</>;
  const { nickname, gap } = rival;
  return <>{t(gap > 0 ? "rival.gap" : "rival.tie", { name: nickname, gap: new Intl.NumberFormat(locale).format(gap) })}</>;
}
