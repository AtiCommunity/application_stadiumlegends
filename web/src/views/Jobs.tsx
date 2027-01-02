import { useState } from "react";
import type { Player } from "../../../server/src/api.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { shiftOf } from "../activities/shifts.tsx";
import { Clerk, Office } from "../character/Office.tsx";
import { en } from "../i18n/en.ts";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Place } from "../progress/Place.tsx";
import { jobTitle } from "../progress/Status.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { tierOf } from "../tiers.ts";

/** How long to work, one hour at a time or by sliding. */
function Hours({ hours, max, onChange }: { hours: number; max: number; onChange(hours: number): void }) {
  const { t } = useLocale();
  return (
    <div className="hours" role="group" aria-labelledby="hours">
      <p><span id="hours">{t("jobs.hours")}</span> <output>{t("sheet.hours", { hours })}</output></p>
      <button type="button" className="step" aria-label={t("jobs.hours.less")} disabled={hours <= 1} onClick={() => onChange(hours - 1)}>−</button>
      <div className="scale">
        <input type="range" min={1} max={max} value={hours} aria-labelledby="hours" aria-valuetext={t("sheet.hours", { hours })}
          onChange={(event) => onChange(Number(event.target.value))} />
        <div className="marks" aria-hidden="true">{Array.from({ length: max }, (_, index) => <span key={index}>{index + 1}</span>)}</div>
      </div>
      <button type="button" className="step" aria-label={t("jobs.hours.more")} disabled={hours >= max} onClick={() => onChange(hours + 1)}>+</button>
    </div>
  );
}

export function Jobs({ player }: { player: Player }) {
  const { t, locale } = useLocale();
  const { maxHours } = SETTINGS.jobs;
  const { known, startJob } = useProgress();
  const [hours, setHours] = useState(1);
  const activity = typeof known === "object" ? known.progress.activity : null;
  const shift = activity?.kind === "job" ? shiftOf(activity.job) : null;
  const tier = tierOf(typeof known === "object" ? known.progress.popularity.level : 1);
  const ahead = typeof known === "object" ? known.ahead : 0;
  /** When the work would be over, drinks included. */
  const end = (speed: number) => new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" })
    .format(Date.now() + ahead + hours * (1 - speed) * 3_600_000);
  return (
    <Place
      title={t("jobs.title")}
      heading={t("jobs.offers")}
      action={t("training.work")}
      kind="job"
      backdrop={() => (shift ? <shift.Place tier={tier} /> : <Office tier={tier} />)}
      host={() => <Clerk tier={tier} />}
      busy={shift && <shift.Scene player={player} tier={tier} />}
      remarks={({ combo }) => (combo.count > 1 ? [t("combo.end", { count: combo.count })] : [])}
      choices={(progress) => progress.jobs.map(({ job, coinsPerHour }) => {
        const title = jobTitle(job);
        const line = `${title}.line`;
        return {
          id: job,
          name: t(title),
          text: Object.hasOwn(en, line) ? t(line as MessageKey) : "",
          facts: [
            [t("sheet.hourly"), t("sheet.coins", { coins: coinsPerHour })],
            [t("sheet.pay"), t("sheet.coins", { coins: coinsPerHour * hours })],
            [t("sheet.fame"), t("sheet.points", { points: SETTINGS.jobs.popularityPerHour * hours })],
            [t("jobs.end"), end(progress.speed)],
          ],
          setting: <Hours hours={hours} max={maxHours} onChange={setHours} />,
          obstacle: null,
          onStart: () => void startJob(job, hours),
        };
      })}
    />
  );
}
