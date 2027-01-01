import type { ClubCard } from "../../../server/src/api.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { clubName } from "../matches/club.ts";
import { Crest } from "../matches/Crest.tsx";
import { Link } from "../navigation.tsx";

/** How many members a club may have: matches take eleven, and players keep a few on the bench. */
export const placesOf = ({ game }: ClubCard) => (game === null ? SETTINGS.club.places : SETTINGS.club.gamePlaces);

/** A club in a list. */
export function ClubRow({ club }: { club: ClubCard }) {
  const { t } = useLocale();
  return (
    <li>
      <Link className="club-row" href={`/clubs/${club.id}`}>
        <Crest design={club.crest} />
        <span className="name">
          <strong>{clubName(t, club)}</strong>
          {club.game === null && <small>{t(club.open ? "club.open" : "club.closed")}</small>}
        </span>
        <span className="count">{t("club.size", { members: club.members, places: placesOf(club) })}</span>
      </Link>
    </li>
  );
}
