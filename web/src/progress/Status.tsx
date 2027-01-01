/** The talent, and what the player is doing. Coins and energy are around the screen, see Frame. */
import type { Activity, Reward } from "../../../server/src/api.ts";
import { en } from "../i18n/en.ts";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Countdown } from "./Countdown.tsx";
import { useProgress } from "./useProgress.tsx";

/** The title of a job, even of one that left the game since. */
export const jobTitle = (job: string): MessageKey =>
  (Object.hasOwn(en, `job.${job}`) ? `job.${job}` : "job.unknown") as MessageKey;

export function useSubject() {
  const { t } = useLocale();
  return (about: Activity | Reward) => t(about.kind === "job" ? jobTitle(about.job) : `skill.${about.skill}`);
}

/** What has just been finished. */
export function News({ reward }: { reward: Reward | null }) {
  const { t } = useLocale();
  const subject = useSubject();
  return (
    <div role="status">
      {reward && (
        <p className="reward">
          {reward.kind === "job"
            ? t("reward.job", { subject: subject(reward), coins: reward.coins })
            : t(reward.points > 1 ? "reward.coached" : "reward.training", { subject: subject(reward), points: reward.points })}
        </p>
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

export function Status() {
  const { t } = useLocale();
  const subject = useSubject();
  const { known } = useProgress();
  if (known === "loading") return <div className="status" aria-busy="true" />;
  if (known === "unreachable") return <OutOfReach />;
  const { progress: { talent, activity, reward }, ahead } = known;
  return (
    <section className="status" aria-label={t("status.label")}>
      <dl>
        <div><dt>{t("status.talent")}</dt><dd>{talent}</dd></div>
      </dl>
      {activity && (
        <p className="activity">
          <span>{t(`activity.${activity.kind}`, { subject: subject(activity) })}</span>
          <Countdown end={activity.endsAt} ahead={ahead} />
        </p>
      )}
      <News reward={reward} />
    </section>
  );
}
