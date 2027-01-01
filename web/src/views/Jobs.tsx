import type { Player } from "../../../server/src/api.ts";
import { Character } from "../character/Character.tsx";
import { Clerk, Office } from "../character/Office.tsx";
import { Pitch } from "../character/Scene.tsx";
import { en } from "../i18n/en.ts";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { JobsIcon } from "../icons.tsx";
import { Place } from "../progress/Place.tsx";
import { jobTitle } from "../progress/Status.tsx";
import { useProgress } from "../progress/useProgress.tsx";

export function Jobs({ player }: { player: Player }) {
  const { t } = useLocale();
  const { known, startJob } = useProgress();
  const working = typeof known === "object" && known.progress.activity?.kind === "job";
  return (
    <Place
      title={t("jobs.title")}
      heading={t("jobs.offers")}
      action={t("training.work")}
      kind="job"
      backdrop={working ? <Pitch /> : <Office />}
      host={<Clerk />}
      busy={<><Character look={player.look} outfit={player.outfit} label={player.nickname} /><div className="prop"><JobsIcon /></div></>}
      remark={({ combo }) => (combo.count > 1 ? t("combo.end", { count: combo.count }) : null)}
      choices={(progress) => progress.jobs.map(({ job, minutes, energy, coins }) => {
        const title = jobTitle(job);
        const line = `${title}.line`;
        return {
          id: job,
          name: t(title),
          text: Object.hasOwn(en, line) ? t(line as MessageKey) : "",
          facts: [
            [t("sheet.minutes"), t("sheet.time", { minutes })],
            [t("sheet.energy"), `−${energy}`],
            [t("sheet.pay"), t("sheet.coins", { coins })],
          ],
          obstacle: progress.energy < energy ? t("obstacle.energy") : null,
          onStart: () => void startJob(job),
        };
      })}
    />
  );
}
