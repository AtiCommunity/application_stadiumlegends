import { useState } from "react";
import type { Club } from "../../../server/src/api.ts";
import type { Position } from "../../../server/src/look.ts";
import { may } from "../../../server/src/game/club.ts";
import { FORMATION } from "../../../server/src/game/formation.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import type { Acting } from "./useClub.tsx";

type Places = NonNullable<Club["inside"]>["lineup"];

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
export function Lineup({ club, lineup, act, sending, onClose }: Acting & { club: Club; lineup: Places; onClose(): void }) {
  const { t } = useLocale();
  const saved = lineup.map(({ id, wished }) => (wished ? id : null));
  const [editing, setEditing] = useState(false);
  const [wishes, setWishes] = useState(saved);
  const chooses = club.game === null && club.you !== null && may(club.you.role, "lineUp");
  const give = (place: number, member: number | null) =>
    setWishes((before) => before.map((wish, other) => (other === place ? member : wish === member ? null : wish)));
  const save = async () => {
    if (await act("PUT", "/api/club/lineup", { places: wishes })) setEditing(false);
  };
  const cancel = () => {
    setWishes(saved);
    setEditing(false);
  };

  // One player and the number of the place.
  const spot = (place: number) => {
    const position = FORMATION[place]!;
    const kept = wishes[place] === saved[place];
    // A new wish has not been measured yet: only who and where can be said of it.
    const same = kept && lineup[place]!.id !== null;
    const person = club.people.find(({ id }) => id === (wishes[place] ?? (same ? lineup[place]!.id : null)));
    return (
      <li key={place}>
        <span className="shirt" aria-hidden="true">{place + 1}</span>
        <small className="unseen">{t(`position.${position}`)}</small>
        {editing ? (
          <select
            aria-label={t("lineup.place", { position: t(`position.${position}`), number: place + 1 })}
            value={wishes[place] ?? ""}
            onChange={(event) => give(place, event.target.value === "" ? null : Number(event.target.value))}
          >
            <option value="">{t("lineup.auto")}</option>
            {club.people.map(({ id, nickname, position }) => <option key={id} value={id}>{`${nickname} · ${t(`position.${position}`)}`}</option>)}
          </select>
        ) : <strong>{person?.nickname ?? t(kept ? "lineup.substitute" : "lineup.auto")}</strong>}
        {person && person.position !== position && <small className="lost">{t("lineup.lost")}</small>}
        {kept && !editing && <small>{t("lineup.strength", { strength: lineup[place]!.strength })}</small>}
      </li>
    );
  };

  return (
    <section className="tactics" aria-labelledby="lineup">
      <header>
        <h2 id="lineup">{t("lineup.title")}</h2>
        {chooses && !editing && <button type="button" className="button" onClick={() => setEditing(true)}>{t("lineup.edit")}</button>}
        {editing ? (
          <>
            <button type="button" className="button" aria-disabled={sending} onClick={() => void save()}>{t("lineup.save")}</button>
            <button type="button" className="button plain" onClick={cancel}>{t("confirmation.cancel")}</button>
          </>
        ) : <button type="button" className="button plain" aria-label={t("popup.close")} title={t("popup.close")} onClick={onClose}>✕</button>}
      </header>
      <div className="field-board">
        <Lines />
        {LINES.map((line) => <ol key={line} className={line}>{FORMATION.flatMap((position, place) => (position === line ? [spot(place)] : []))}</ol>)}
      </div>
      <p className="hint">{t("lineup.text")}</p>
    </section>
  );
}
