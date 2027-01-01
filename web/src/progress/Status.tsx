/** Energy, coins, talent, and what the player is doing. Shown at the top of several screens. */
import type { Activity, Progress, Reward } from "../../../server/src/api.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { en } from "../i18n/en.ts";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Countdown } from "./Countdown.tsx";
import { useProgress } from "./useProgress.tsx";

/** The title of a job, even of one that left the game since. */
export const jobTitle = (job: string): MessageKey =>
  (Object.hasOwn(en, `job.${job}`) ? `job.${job}` : "job.unknown") as MessageKey;

function useSubject() {
  const { t } = useLocale();
  return (about: Activity | Reward) => t(about.kind === "job" ? jobTitle(about.job) : `skill.${about.skill}`);
}

function Now({ progress, ahead }: { progress: Progress; ahead: number }) {
  const { t } = useLocale();
  const subject = useSubject();
  const { activity, reward } = progress;
  return (
    <>
      {activity && (
        <p className="activity">
          <span>{t(`activity.${activity.kind}`, { subject: subject(activity) })}</span>
          <Countdown end={activity.endsAt} ahead={ahead} />
        </p>
      )}
      <div role="status">
        {reward && (
          <p className="reward">
            {reward.kind === "job"
              ? t("reward.job", { subject: subject(reward), coins: reward.coins })
              : t(reward.points > 1 ? "reward.coached" : "reward.training", { subject: subject(reward), points: reward.points })}
          </p>
        )}
      </div>
    </>
  );
}

export function Status() {
  const { t } = useLocale();
  const { known, refresh } = useProgress();
  if (known === "loading") return <div className="status" aria-busy="true" />;
  if (known === "unreachable") {
    return (
      <div className="status">
        <p>{t("error.unreachable")}</p>
        <button type="button" className="button" onClick={() => void refresh()}>{t("error.retry")}</button>
      </div>
    );
  }
  const { progress, ahead } = known;
  return (
    <section className="status" aria-label={t("status.label")}>
      <dl>
        <div><dt>{t("status.energy")}</dt><dd>{`${progress.energy} / ${SETTINGS.energyPerDay}`}</dd></div>
        <div><dt>{t("status.coins")}</dt><dd>{progress.coins}</dd></div>
        <div><dt>{t("status.talent")}</dt><dd>{progress.talent}</dd></div>
      </dl>
      <Now progress={progress} ahead={ahead} />
    </section>
  );
}
