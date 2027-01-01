import { useState } from "react";
import type { Club } from "../../../server/src/api.ts";
import { may } from "../../../server/src/game/club.ts";
import { FORMATION } from "../../../server/src/game/formation.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import type { Acting } from "./useClub.tsx";

type Places = NonNullable<Club["inside"]>["lineup"];

/** Who would play now. The president and the captains may open a list per place: the places they leave are for the assistant. */
export function Lineup({ club, lineup, act, sending }: Acting & { club: Club; lineup: Places }) {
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

  return (
    <section aria-labelledby="lineup">
      <h2 id="lineup">{t("lineup.title")}</h2>
      <p className="hint">{t("lineup.text")}</p>
      <ol className="members">
        {FORMATION.map((position, place) => {
          // A new wish has not been measured yet: only who and where can be said of it.
          const same = wishes[place] === saved[place] && lineup[place]!.id !== null;
          const person = club.people.find(({ id }) => id === (wishes[place] ?? (same ? lineup[place]!.id : null)));
          return (
            <li key={place}>
              <span className="name">
                <small>{t(`position.${position}`)}</small>
                <strong>{person?.nickname ?? t(wishes[place] === saved[place] ? "lineup.substitute" : "lineup.auto")}</strong>
                {person && person.position !== position && <small className="lost">{t("lineup.lost")}</small>}
              </span>
              {wishes[place] === saved[place] && <span className="talent">{t("lineup.strength", { strength: lineup[place]!.strength })}</span>}
              {editing && (
                <select
                  aria-label={t("lineup.place", { position: t(`position.${position}`), number: place + 1 })}
                  value={wishes[place] ?? ""}
                  onChange={(event) => give(place, event.target.value === "" ? null : Number(event.target.value))}
                >
                  <option value="">{t("lineup.auto")}</option>
                  {club.people.map(({ id, nickname, position }) => <option key={id} value={id}>{`${nickname} · ${t(`position.${position}`)}`}</option>)}
                </select>
              )}
            </li>
          );
        })}
      </ol>
      {chooses && !editing && <button type="button" className="button plain" onClick={() => setEditing(true)}>{t("lineup.edit")}</button>}
      {editing && (
        <>
          <button type="button" className="button" aria-disabled={sending} onClick={() => void save()}>{t("lineup.save")}</button>
          <button type="button" className="quiet" onClick={cancel}>{t("confirmation.cancel")}</button>
        </>
      )}
    </section>
  );
}
