/** What the player is doing, and what to say without the server. */
import type { Activity } from "../../../server/src/api.ts";
import { en } from "../i18n/en.ts";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { useProgress } from "./useProgress.tsx";

/** The title of a job, even of one that left the game since. */
export const jobTitle = (job: string): MessageKey =>
  (Object.hasOwn(en, `job.${job}`) ? `job.${job}` : "job.unknown") as MessageKey;

export function useSubject() {
  const { t } = useLocale();
  return (about: Activity) => t(about.kind === "job" ? jobTitle(about.job) : `skill.${about.skill}`);
}

/** Said to who cannot see the gains fly away. */
export function News() {
  const { t } = useLocale();
  const { known } = useProgress();
  return <div role="status" className="unseen">{typeof known === "object" && known.progress.reward && t("gains.collected")}</div>;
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
