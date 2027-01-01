import type { ReactNode } from "react";
import type { Player, Progress } from "../../../server/src/api.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { SKILLS, WEIGHTS } from "../../../server/src/game/skills.ts";
import { en } from "../i18n/en.ts";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Action } from "../progress/Action.tsx";
import { jobTitle, Status } from "../progress/Status.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { useTitle } from "../useTitle.ts";

interface ChoiceProps {
  id: string;
  title: string;
  line: string;
  facts: string[];
  action: string;
  busy: boolean;
  /** Why it cannot start, apart from being busy. */
  obstacle: string | null;
  onStart(): void;
}

/** One thing to do. */
function Choice({ id, title, line, facts, action, busy, obstacle, onStart }: ChoiceProps) {
  return (
    <li className="choice">
      <h3 id={id}>{title}</h3>
      <p className="hint">{line}</p>
      <p className="facts">{facts.map((fact) => <span key={fact}>{fact}</span>)}</p>
      <Action about={id} obstacle={obstacle} busy={busy} onPress={onStart}>{action}</Action>
    </li>
  );
}

/** What both screens have around their choices. */
function useChoosing(progress: Progress) {
  const { t } = useLocale();
  return {
    busy: progress.activity !== null,
    tooTired: (needed: number) => (progress.energy < needed ? t("obstacle.energy") : null),
    facts: (minutes: number, energy: number) => [t("fact.minutes", { minutes }), t("fact.energy", { energy })],
  };
}

/** Says when the energy comes back, once there is not enough left for anything. */
function Tired({ progress }: { progress: Progress }) {
  const { t, locale } = useLocale();
  const smallest = Math.min(...progress.jobs.map((offer) => offer.energy));
  if (progress.energy >= smallest) return null;
  const time = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(new Date(progress.nextDayAt));
  return <p className="tired">{t("training.tired", { time })}</p>;
}

function Offers({ progress }: { progress: Progress }) {
  const { t } = useLocale();
  const { startJob } = useProgress();
  const { busy, tooTired, facts } = useChoosing(progress);
  return (
    <ul className="choices">
      {progress.jobs.map((offer) => {
        const title = jobTitle(offer.job);
        const line = `${title}.line`;
        return (
          <Choice
            key={offer.job}
            id={`job-${offer.job}`}
            title={t(title)}
            line={Object.hasOwn(en, line) ? t(line as MessageKey) : ""}
            facts={[...facts(offer.minutes, offer.energy), t("fact.pay", { coins: offer.coins })]}
            action={t("training.work")}
            busy={busy}
            obstacle={tooTired(offer.energy)}
            onStart={() => void startJob(offer.job)}
          />
        );
      })}
    </ul>
  );
}

function Skills({ progress, player }: { progress: Progress; player: Player }) {
  const { t } = useLocale();
  const { startTraining } = useProgress();
  const { busy, tooTired, facts } = useChoosing(progress);
  const { energy, minutes } = SETTINGS.training;
  return (
    <ul className="choices">
      {SKILLS.map((skill) => {
        const price = progress.prices[skill];
        const missing = price - progress.coins;
        return (
          <Choice
            key={skill}
            id={`skill-${skill}`}
            title={t(`skill.${skill}`)}
            line={t("training.weight", { points: progress.skills[skill], percent: WEIGHTS[player.position][skill] })}
            facts={[...facts(minutes, energy), t("fact.price", { coins: price })]}
            action={t("training.train")}
            busy={busy}
            obstacle={tooTired(energy) ?? (missing > 0 ? t("obstacle.coins", { coins: missing }) : null)}
            onStart={() => void startTraining(skill)}
          />
        );
      })}
    </ul>
  );
}

function Ground({ title, text, children }: { title: string; text?: string; children(progress: Progress): ReactNode }) {
  const { t } = useLocale();
  const { known, failure } = useProgress();
  useTitle(title);
  return (
    <main className="training">
      <h1>{title}</h1>
      {text && <p className="tagline">{text}</p>}
      <Status />
      {failure && <p className="failure" role="alert">{t(failure)}</p>}
      {typeof known === "object" && (
        <>
          <Tired progress={known.progress} />
          {children(known.progress)}
        </>
      )}
    </main>
  );
}

export function Training({ player }: { player: Player }) {
  const { t } = useLocale();
  return <Ground title={t("training.title")}>{(progress) => <Skills progress={progress} player={player} />}</Ground>;
}

export function Jobs() {
  const { t } = useLocale();
  return <Ground title={t("jobs.title")} text={t("jobs.text")}>{(progress) => <Offers progress={progress} />}</Ground>;
}
