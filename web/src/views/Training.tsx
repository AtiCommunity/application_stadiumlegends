import type { Player, Progress } from "../../../server/src/api.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { SKILLS, WEIGHTS } from "../../../server/src/game/skills.ts";
import { en } from "../i18n/en.ts";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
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

/** One thing to do. Out of reach, its button stays focusable and says why. */
function Choice({ id, title, line, facts, action, busy, obstacle, onStart }: ChoiceProps) {
  const blocked = busy || obstacle !== null;
  return (
    <li className="choice">
      <h3 id={id}>{title}</h3>
      <p className="hint">{line}</p>
      <p className="facts">{facts.map((fact) => <span key={fact}>{fact}</span>)}</p>
      {obstacle && <p className="obstacle" id={`${id}-obstacle`}>{obstacle}</p>}
      <button
        type="button"
        className="button"
        aria-disabled={blocked}
        aria-describedby={obstacle ? `${id} ${id}-obstacle` : id}
        onClick={() => {
          if (!blocked) onStart();
        }}
      >
        {action}
      </button>
    </li>
  );
}

function Choices({ progress, player }: { progress: Progress; player: Player }) {
  const { t, locale } = useLocale();
  const { startJob, startTraining } = useProgress();
  const busy = progress.activity !== null;
  const { energy, minutes } = SETTINGS.training;
  const tooTired = (needed: number) => (progress.energy < needed ? t("obstacle.energy") : null);
  const facts = (time: number, effort: number) => [t("fact.minutes", { minutes: time }), t("fact.energy", { energy: effort })];
  const smallest = Math.min(...progress.jobs.map((offer) => offer.energy));

  return (
    <>
      {progress.energy < smallest && (
        <p className="tired">
          {t("training.tired", {
            time: new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(new Date(progress.nextDayAt)),
          })}
        </p>
      )}
      <h2>{t("training.jobs")}</h2>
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
      <h2>{t("training.skills")}</h2>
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
    </>
  );
}

export function Training({ player }: { player: Player }) {
  const { t } = useLocale();
  const { known, failure } = useProgress();
  useTitle(t("training.title"));
  return (
    <main className="training">
      <h1>{t("training.title")}</h1>
      <Status />
      {failure && <p className="failure" role="alert">{t(failure)}</p>}
      {typeof known === "object" && <Choices progress={known.progress} player={player} />}
    </main>
  );
}
