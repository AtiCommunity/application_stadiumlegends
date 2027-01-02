import type { ReactNode } from "react";
import type { Club } from "../../../server/src/api.ts";
import { PositionName } from "../character/PositionChoice.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { CharacterLink, PlayerLink } from "../rankings/PlayerLink.tsx";
import { placesOf } from "./ClubRow.tsx";

type Person = Club["people"][number];

/** Who belongs to a club, then who fills the empty places of its side. `children`: what the reader may do about each of them. */
export function Members({ club, nickname, children }: { club: Club; nickname: string; children?(person: Person): ReactNode }) {
  const { t } = useLocale();
  const free = placesOf(club) - club.members;
  return (
    <section aria-labelledby="members">
      <h2 id="members">{t("club.members", { members: club.members, places: placesOf(club) })}</h2>
      <ul className="members">
        {club.people.map((person) => (
          <li key={person.id} className={person.nickname === nickname ? "you" : undefined}>
            <b className="number" aria-label={t("club.number", { number: person.number })}>{person.number}</b>
            <span className="name">
              <PlayerLink nickname={person.nickname} />
              <small>
                <PositionName position={person.position} />
                {person.role !== "member" && <b className="role">{t(`role.${person.role}`)}</b>}
                {!person.active && <em>{t("club.away")}</em>}
              </small>
            </span>
            <span className="talent">{t("club.talent", { talent: person.talent })}</span>
            {children?.(person)}
          </li>
        ))}
        {club.substitutes.map(({ place, number, name, position, talent }) => (
          <li key={`substitute ${place}`} className="substitute">
            <b className="number" aria-label={t("club.number", { number })}>{number}</b>
            <span className="name">
              <CharacterLink name={name} club={club.id} place={place} />
              <small>
                <PositionName position={position} />
                <em>{t("club.substitute")}</em>
              </small>
            </span>
            <span className="talent">{t("club.talent", { talent })}</span>
          </li>
        ))}
        {free > 0 && <li className="free">{t(free === 1 ? "club.free.one" : "club.free", { free })}</li>}
      </ul>
      {club.substitutes.length > 0 && <p className="hint">{t("club.extras")}</p>}
    </section>
  );
}
