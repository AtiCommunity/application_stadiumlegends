import { useState } from "react";
import type { Club } from "../../../server/src/api.ts";
import type { Position } from "../../../server/src/look.ts";
import { may } from "../../../server/src/game/club.ts";
import { FORMATIONS, moveWishes, type Formation } from "../../../server/src/game/formation.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { coachFor, knownTactics, TACTICS } from "../../../server/src/game/tactics.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import type { Acting } from "./useClub.tsx";

const NAMES = Object.keys(FORMATIONS) as Formation[];

const LINES: readonly Position[] = ["goalkeeper", "defender", "midfielder", "forward"];

/** Half a pitch seen from above, the goal at the bottom. */
const Lines = () => (
  <svg className="scenery" viewBox="0 0 400 400" preserveAspectRatio="none" aria-hidden="true">
    <rect width="400" height="400" fill="#3f9a28" />
    {[0, 2, 4, 6].map((stripe) => <path key={stripe} d={`M0 ${stripe * 50}H400V${stripe * 50 + 50}H0Z`} fill="#378a22" />)}
    <path d="M10 -20V390H390V-20M10 0H390M150 0Q150 60 200 60T250 0M90 390V300H310V390M150 390V345H250V390" fill="none" stroke="#fff" strokeWidth="3" opacity=".75" />
  </svg>
);

/** Who would play now, on the pitch, in place of the ground. The president and the captains may open a list per place: the places they leave are for the assistant. */
export function Lineup({ club, act, sending, onClose }: Acting & { club: Club; onClose(): void }) {
  const { t, locale } = useLocale();
  const { formation: savedFormation, levels, inside } = club;
  // Neither its tactic nor its strength are told to visitors: they may be the next opponents.
  const savedTactic = inside?.tactic ?? "balanced";
  const lineup = inside?.lineup ?? club.eleven.map((id) => ({ id, wished: false, strength: null }));
  const saved = lineup.map(({ id, wished }) => (wished ? id : null));
  const current = { formation: savedFormation, tactic: savedTactic, wishes: saved };
  /** Null: nobody is changing anything, and the board follows the club. */
  const [draft, setDraft] = useState<typeof current | null>(null);
  const editing = draft !== null;
  const { formation, tactic, wishes } = draft ?? current;
  const edit = (changes: Partial<typeof current>) => setDraft({ formation, tactic, wishes, ...changes });
  const chooses = club.game === null && club.you !== null && may(club.you.role, "lineUp");
  const give = (place: number, member: number | null) =>
    edit({ wishes: wishes.map((wish, other) => (other === place ? member : wish === member ? null : wish)) });
  const save = async () => {
    if (await act("PUT", "/api/club/lineup", { formation, tactic, places: wishes })) setDraft(null);
  };
  const change = (step: number) => {
    const next = NAMES.at((NAMES.indexOf(formation) + step) % NAMES.length)!;
    edit({ formation: next, wishes: moveWishes(wishes, formation, next) });
  };
  const known = knownTactics(levels.coach);
  const next = TACTICS.find((other) => !known.includes(other));
  const percent = new Intl.NumberFormat(locale, { style: "percent", signDisplay: "exceptZero" });
  const effects = (["defender", "midfielder", "forward"] as const).flatMap((line) => {
    const change = SETTINGS.match.tactics[tactic][line];
    return change === 0 ? [] : [t(`tactic.${line}`, { percent: percent.format(change) })];
  });

  // One player, in their own shirt: the same number as in the squad and in the match.
  const spot = (place: number) => {
    const position = FORMATIONS[formation][place]!;
    const kept = formation === savedFormation && wishes[place] === saved[place];
    // A new wish has not been measured yet: only who and where can be said of it.
    const { strength } = lineup[place]!;
    const same = kept && lineup[place]!.id !== null;
    // While places change, nobody knows yet whom the assistant will put where.
    const person = club.people.find(({ id }) => id === (wishes[place] ?? (same && !editing ? lineup[place]!.id : null)));
    const substitute = kept && !editing && !person ? club.substitutes.find((one) => one.place === place) : undefined;
    return (
      <li key={place}>
        <span className="shirt" aria-hidden="true">{person?.number ?? substitute?.number ?? "?"}</span>
        <small className="unseen">{t(`position.${position}`)}</small>
        {editing ? (
          <>
            <strong className="pick" aria-hidden="true">{person?.nickname ?? t("lineup.free")}</strong>
            <select
              aria-label={t("lineup.place", { position: t(`position.${position}`), number: place + 1 })}
              value={wishes[place] ?? ""}
              onChange={(event) => give(place, event.target.value === "" ? null : Number(event.target.value))}
            >
              <option value="">{t("lineup.auto")}</option>
              {club.people.map(({ id, nickname, position }) => <option key={id} value={id}>{`${nickname} · ${t(`position.${position}`)}`}</option>)}
            </select>
          </>
        ) : <strong>{person?.nickname ?? substitute?.name ?? t("lineup.auto")}</strong>}
        {substitute && <small><em>{t("club.substitute")}</em></small>}
        {person && person.position !== position && <small className="lost">{t("lineup.lost")}</small>}
        {kept && !editing && strength !== null && <small>{t("lineup.strength", { strength })}</small>}
      </li>
    );
  };

  return (
    <section className="tactics" aria-labelledby="lineup">
      <header>
        <h2 id="lineup" className={editing ? "unseen" : undefined}>{t("lineup.title")}{!editing && <> <b>{formation}</b></>}</h2>
        {editing && (
          <div className="turn" role="group" aria-label={t("lineup.formation")}>
            <button type="button" className="arrow" aria-label={t("lineup.previous")} onClick={() => change(-1)}>◀</button>
            <b aria-live="polite">{formation}</b>
            <button type="button" className="arrow" aria-label={t("lineup.next")} onClick={() => change(1)}>▶</button>
          </div>
        )}
        {chooses && !editing && <button type="button" className="button" onClick={() => edit({})}>{t("lineup.edit")}</button>}
        {editing ? (
          <>
            <button type="button" className="button" aria-disabled={sending} onClick={() => void save()}>{t("lineup.save")}</button>
            <button type="button" className="button plain" onClick={() => setDraft(null)}>{t("confirmation.cancel")}</button>
          </>
        ) : <button type="button" className="button plain" aria-label={t("popup.close")} title={t("popup.close")} onClick={onClose}>✕</button>}
      </header>
      {inside && <p className="plan">
        {editing && known.length > 1 ? (
          <span className="turn" role="group" aria-label={t("tactic.title")}>
            <button type="button" className="arrow" aria-label={t("tactic.previous")} onClick={() => edit({ tactic: known.at(known.indexOf(tactic) - 1)! })}>◀</button>
            <b aria-live="polite">{t(`tactic.${tactic}`)}</b>
            <button type="button" className="arrow" aria-label={t("tactic.next")} onClick={() => edit({ tactic: known[(known.indexOf(tactic) + 1) % known.length]! })}>▶</button>
          </span>
        ) : <span>{t("tactic.title")} <b>{t(`tactic.${tactic}`)}</b></span>}
        <small>{effects.join(", ") || t("tactic.nothing")}</small>
      </p>}
      <div className="field-board">
        <Lines />
        {LINES.map((line) => <ol key={line} className={line}>{FORMATIONS[formation].flatMap((position, place) => (position === line ? [spot(place)] : []))}</ol>)}
      </div>
      {inside && <p className="hint">{next && `${t("tactic.learn", { tactic: t(`tactic.${next}`), level: coachFor(next) })} `}{t("lineup.text")}</p>}
    </section>
  );
}
