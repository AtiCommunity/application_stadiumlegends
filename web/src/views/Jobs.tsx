import { useState } from "react";
import type { Player } from "../../../server/src/api.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { Character } from "../character/Character.tsx";
import { Clerk, Office } from "../character/Office.tsx";
import { Pitch } from "../character/Scene.tsx";
import { en } from "../i18n/en.ts";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { JobsIcon } from "../icons.tsx";
import { shirtOf } from "../matches/shirts.ts";
import { Place } from "../progress/Place.tsx";
import { jobTitle } from "../progress/Status.tsx";
import { useProgress } from "../progress/useProgress.tsx";

export function Jobs({ player }: { player: Player }) {
  const { t, locale } = useLocale();
  const time = (value: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value);
  const { known, startJob } = useProgress();
  const [hours, setHours] = useState(1);
  const working = typeof known === "object" && known.progress.activity?.kind === "job";
  return (
    <Place
      title={t("jobs.title")}
      heading={t("jobs.offers")}
      action={t("training.work")}
      kind="job"
      backdrop={working ? <Pitch /> : <Office />}
      host={<Clerk />}
      busy={<><Character look={player.look} shirt={shirtOf(player.club)} label={player.nickname} /><div className="prop"><JobsIcon /></div></>}
      remark={({ combo }) => (combo.count > 1 ? t("combo.end", { count: combo.count }) : null)}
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
          ],
          setting: (
            <label className="hours">
              <span>{t("sheet.minutes")}</span>
              <input type="range" min={1} max={SETTINGS.jobs.maxHours} value={hours} aria-valuetext={t("sheet.hours", { hours: time(hours * (1 - progress.speed)) })}
                onChange={(event) => setHours(Number(event.target.value))} />
              <output>{t("sheet.hours", { hours: time(hours * (1 - progress.speed)) })}</output>
            </label>
          ),
          obstacle: null,
          onStart: () => void startJob(job, hours),
        };
      })}
    />
  );
}
