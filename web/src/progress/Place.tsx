/** A place where the player spends energy: a scene, a list of choices, and the sheet of the chosen one. */
import { useState, type ReactNode } from "react";
import type { Activity, Progress } from "../../../server/src/api.ts";
import { MS_PER_ENERGY } from "../../../server/src/game/energy.ts";
import { WashedContext } from "../character/body.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { StarIcon } from "../icons.tsx";
import { Refusal } from "../Refusal.tsx";
import { tierOf, WASHED_FROM } from "../tiers.ts";
import { useTitle } from "../useTitle.ts";
import { Action } from "./Action.tsx";
import { Countdown, useTimeLeft } from "./Countdown.tsx";
import { gainsAt } from "./gains.ts";
import { Gains, Uncollected } from "./Gains.tsx";
import { News, OutOfReach, useSubject } from "./Status.tsx";
import { useProgress } from "./useProgress.tsx";

export interface Choice {
  id: string;
  name: string;
  /** Written at the end of its line in the list. */
  note?: string;
  /** It brings a star. */
  star?: boolean;
  text: string;
  facts: [name: string, value: string][];
  /** What is left to choose about it. */
  setting?: ReactNode;
  /** Why it cannot start, apart from being busy. */
  obstacle: string | null;
  onStart(): void;
}

interface PlaceProps {
  title: string;
  /** Above the list. */
  heading: string;
  action: string;
  /** What is done here: the scene then only shows that. */
  kind: Activity["kind"];
  /** `chosen`: the choice whose sheet is open. None while something goes on. */
  backdrop(chosen?: string): ReactNode;
  /** Who is there, before anything starts. */
  host(chosen?: string): ReactNode;
  /** The player at it. */
  busy: ReactNode;
  choices(progress: Progress): Choice[];
  /** Below the list. */
  remarks?(progress: Progress): string[];
}

/** Asks once more: nothing is given back. */
function Cancel({ kind }: { kind: Activity["kind"] }) {
  const { t } = useLocale();
  const { cancel } = useProgress();
  const [asking, setAsking] = useState(false);
  if (!asking) return <button type="button" className="button plain" onClick={() => setAsking(true)}>{t("activity.cancel")}</button>;
  return (
    <div className="question" role="group" aria-label={t("activity.cancel")}>
      <p role="status">{t(`activity.cancel.${kind}`)}</p>
      <button type="button" className="button" onClick={() => void cancel()}>{t("activity.cancel.yes")}</button>
      <button type="button" className="button plain" onClick={() => setAsking(false)}>{t("activity.cancel.no")}</button>
    </div>
  );
}

function Running({ activity, ahead, children }: { activity: Activity; ahead: number; children: ReactNode }) {
  const { t } = useLocale();
  const subject = useSubject();
  useTimeLeft(activity.endsAt, ahead);
  const [start, end] = [Date.parse(activity.startedAt), Date.parse(activity.endsAt)];
  const done = Math.min(1, Math.max(0, (Date.now() + ahead - start) / (end - start)));
  return (
    <>
      <div className="cast">{children}</div>
      <div className="progress-sheet">
        <div className="time-bar">
          <svg viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true"><rect width={100 * done} height="1" fill="#2f6fb5" /></svg>
          <h2>{t(`activity.${activity.kind}`, { subject: subject(activity) })}</h2>
          <Countdown end={activity.endsAt} ahead={ahead} />
        </div>
        <Cancel kind={activity.kind} />
      </div>
    </>
  );
}

interface ChoosingProps {
  heading: string;
  remarks?: string[];
  action: string;
  choices: Choice[];
  host: ReactNode;
  /** The one whose sheet is open. */
  chosen: Choice | undefined;
  onChoose(id: string): void;
  /** What keeps every choice from starting. */
  blocked?: string | null;
  /** The screen where gains must be collected first. */
  uncollected?: string | undefined;
}

/** The list, and the sheet of the chosen one. */
function Choosing({ heading, remarks = [], action, choices, chosen, onChoose, host, blocked = null, uncollected }: ChoosingProps) {
  // Its sheet says it all.
  const single = choices.length === 1;
  return (
    <>
      <div className="cast">{host}</div>
      {(!single || remarks.length > 0) && (
        <section className="offers">
          {!single && (
            <>
              <h2>{heading}</h2>
              <ul>
                {choices.map(({ id, name, note, star }) => (
                  <li key={id}>
                    <button type="button" aria-pressed={id === chosen?.id} onClick={() => onChoose(id)}>
                      <span>{name}{star && <StarIcon />}</span>{note && <> <span>{note}</span></>}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {remarks.map((remark) => <p key={remark} className="remark">{remark}</p>)}
        </section>
      )}
      {chosen && (
        <section className="sheet" aria-labelledby="chosen">
          <h3 id="chosen">{chosen.name}</h3>
          <p>{chosen.text}</p>
          <dl>{chosen.facts.map(([name, value]) => <div key={name} className="fact"><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
          {chosen.setting}
          {uncollected && !blocked ? <Uncollected at={uncollected} /> : <Action about="chosen" obstacle={blocked ?? chosen.obstacle} onPress={chosen.onStart}>{action}</Action>}
        </section>
      )}
    </>
  );
}

/** Says when there will be enough energy to train again. */
function Tired({ progress }: { progress: Progress }) {
  const { t, locale } = useLocale();
  const missing = Math.ceil(Math.min(...progress.trainings.map(({ energy }) => energy))) - progress.energy;
  if (missing <= 0 || progress.nextEnergyAt === null) return null;
  const back = Date.parse(progress.nextEnergyAt) + (missing - 1) * MS_PER_ENERGY;
  const time = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(back);
  return <p className="tired">{t("training.tired", { time })}</p>;
}

export function Place({ title, kind, backdrop, host, busy, choices, remarks, ...choosing }: PlaceProps) {
  const { t } = useLocale();
  const { known, failure } = useProgress();
  useTitle(title);
  const activity = typeof known === "object" && known.progress.activity?.kind === kind ? known.progress.activity : null;
  const [wanted, setWanted] = useState<string | null>(null);
  const offered = typeof known === "object" && !activity ? choices(known.progress) : [];
  const chosen = offered.find(({ id }) => id === wanted) ?? offered[0];
  return (
    <main className="place">
      <h1>{title}</h1>
      {known === "unreachable" && <OutOfReach />}
      <News />
      <Refusal failure={failure} />
      {kind === "training" && typeof known === "object" && <Tired progress={known.progress} />}
      <div className={activity?.gains ? "stage under-way over" : activity ? "stage under-way" : "stage"} aria-busy={known === "loading"}>
        {backdrop(chosen?.id)}
        {typeof known === "object" && (
          <WashedContext value={tierOf(known.progress.popularity.level) >= WASHED_FROM}>
            {activity?.gains
              ? <><div className="cast">{busy}</div><Gains gains={activity.gains} combo={known.progress.combo.count} /></>
              : activity
              ? <Running activity={activity} ahead={known.ahead}>{busy}</Running>
              : <Choosing {...choosing} host={host(chosen?.id)} choices={offered} chosen={chosen} onChoose={setWanted} remarks={remarks?.(known.progress)}
                  blocked={known.progress.activity && !known.progress.activity.gains ? t("error.busy") : null} uncollected={gainsAt(known.progress)[0]} />}
          </WashedContext>
        )}
      </div>
    </main>
  );
}
