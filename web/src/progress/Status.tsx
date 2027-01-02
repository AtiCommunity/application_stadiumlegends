/** What the player has just finished, and what to say without the server. */
import { useEffect } from "react";
import type { Activity, Reward } from "../../../server/src/api.ts";
import { en } from "../i18n/en.ts";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { usePath } from "../navigation.tsx";
import { useProgress } from "./useProgress.tsx";
import { itemName } from "./names.ts";

/** The title of a job, even of one that left the game since. */
export const jobTitle = (job: string): MessageKey =>
  (Object.hasOwn(en, `job.${job}`) ? `job.${job}` : "job.unknown") as MessageKey;

export function useSubject() {
  const { t } = useLocale();
  return (about: Activity | Reward) => t(about.kind === "job" ? jobTitle(about.job) : `skill.${about.skill}`);
}

/** What has just been finished, on the first screen that can tell it. */
export function News() {
  const { t, locale } = useLocale();
  const subject = useSubject();
  const path = usePath();
  const { reward, seeReward, closeReward } = useProgress();
  useEffect(() => {
    if (reward) seeReward(path);
  }, [reward, path, seeReward]);
  return (
    <div role="status">
      {reward && (
        <div className="reward">
          <p>{reward.kind === "job"
            ? t("reward.job", { subject: subject(reward), coins: reward.coins, popularity: reward.popularity })
              + (reward.item ? ` ${t("reward.item", { item: itemName(t, reward.item) })}` : "")
            : t("reward.training", {
              subject: subject(reward), coins: reward.coins,
              points: new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(reward.points),
            }) + (reward.stars ? ` ${t("reward.star")}` : "")}</p>
          <button type="button" className="close" aria-label={t("popup.close")} title={t("popup.close")} onClick={closeReward}>✕</button>
        </div>
      )}
    </div>
  );
}

export function OutOfReach() {
  const { t } = useLocale();
  const { refresh } = useProgress();
  return (
    <div className="status">
      <p>{t("error.unreachable")}</p>
      <button type="button" className="button" onClick={() => void refresh()}>{t("error.retry")}</button>
    </div>
  );
}
