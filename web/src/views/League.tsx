/** The table of a league. */
import { useEffect, useRef, useState } from "react";
import type { League as LeagueData, Player } from "../../../server/src/api.ts";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { clubName } from "../matches/club.ts";
import { Crest } from "../matches/Crest.tsx";
import { Link, navigate } from "../navigation.tsx";
import { Find, findClub } from "../rankings/Find.tsx";
import { groupsOf, leagueName, leaguePath } from "../rankings/league.ts";
import { Room } from "../rankings/Room.tsx";
import { useLoad } from "../useLoad.ts";
import { showRow } from "../usePhone.ts";
import { useTitle } from "../useTitle.ts";
import { NotFound } from "./NotFound.tsx";
import { Unreachable } from "./Unreachable.tsx";

/** `wide`: left out on a phone. */
const COLUMNS: [name: "played" | "won" | "drawn" | "lost" | "difference" | "points", wide: boolean][] = [
  ["played", false], ["won", true], ["drawn", true], ["lost", true], ["difference", false], ["points", false],
];

function Table({ league: { places }, clubId, found }: { league: LeagueData; clubId: number | null; found: number | null }) {
  const row = useRef<HTMLTableRowElement>(null);
  useEffect(() => {
    showRow(row.current);
  }, [found]);
  const { t, locale } = useLocale();
  const signed = new Intl.NumberFormat(locale, { signDisplay: "exceptZero" });
  return (
    <table className="league">
      <thead>
        <tr>
          <th scope="col"><span className="unseen">{t("league.rank")}</span></th>
          <th scope="col">{t("tab.club")}</th>
          {COLUMNS.map(([name, wide]) => (
            <th key={name} scope="col" className={wide ? "wide" : undefined}>
              <span aria-hidden="true" title={t(`league.${name}`)}>{t(`league.${name}.short` as MessageKey)}</span><span className="unseen">{t(`league.${name}`)}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {places.map((place) => {
          const { club, rank, zone } = place;
          const yours = club !== null && club.id === clubId;
          const values = { ...place, difference: signed.format(place.scored - place.conceded) };
          return (
            <tr key={rank} ref={found !== null && club?.id === found ? row : undefined} className={[zone, yours && "you", found !== null && club?.id === found && "found"].filter(Boolean).join(" ")}>
              <td className="rank">{rank}</td>
              <th scope="row">
                <span className="club-cell">
                  <Crest design={club?.crest ?? null} />
                  <span className="name">
                    {club ? <Link href={`/clubs/${club.id}`}>{clubName(t, club)}</Link> : t("club.unknown")}
                    <small>
                      {yours && <b className="role">{t("rankings.yourClub")}</b>}
                      {zone && <span className="zone">{t(`league.${zone}`)}</span>}
                      {club && club.game !== null && <em>{t("clubs.gameRun")}</em>}
                    </small>
                  </span>
                </span>
              </th>
              {COLUMNS.map(([name, wide]) => <td key={name} className={wide ? "wide" : undefined}>{values[name]}</td>)}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

type Place = Parameters<typeof leaguePath>[0];

/** Something between two arrows, each of them leading to a league. */
function Turn({ text, before, after }: { text: string; before: Place | null; after: Place | null }) {
  const { t } = useLocale();
  const arrow = (place: Place | null, sign: string) => place
    ? <Link href={leaguePath(place)} aria-label={leagueName(t, place)}>{sign}</Link>
    : <span aria-hidden="true">{sign}</span>;
  return <div className="turn">{arrow(before, "◀")}<b>{text}</b>{arrow(after, "▶")}</div>;
}

export function League({ level, division, player }: { level: number; division: number; player: Player }) {
  const { t, locale } = useLocale();
  const { data, load } = useLoad<LeagueData>(`/api/leagues/${level}/${division}`);
  const name = leagueName(t, { level, division });
  useTitle(name);
  /** The club that was searched: its table opens, whichever league it plays in. */
  const [found, setFound] = useState<number | null>(() => Number(new URLSearchParams(location.search).get("club")) || null);
  const [missing, setMissing] = useState(false);
  const find = async (text: string) => {
    const club = await findClub(t, text);
    setFound(club?.id ?? null);
    setMissing(!club?.league);
    if (!club?.league) return false;
    navigate(`${leaguePath(club.league)}?club=${club.id}`);
    return true;
  };
  if (data === "missing") return <NotFound />;
  if (data === "unreachable") return <Unreachable onRetry={load} />;
  if (data === "loading") return <main aria-busy="true" />;
  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" }).format(new Date(data.endsAt));
  const own = player.club?.league;
  const yours = own != null && own.level === level && own.division === division;
  return (
    <Room title={name} text={t("league.round", { round: data.round, rounds: data.rounds, day })} current={yours ? "league" : "clubs"} player={player}>
      <nav className="turns" aria-label={t("league.others")}>
        <Turn
          text={t("league.level", { level, levels: data.levels })}
          before={level > 1 ? { level: level - 1, division: Math.ceil(division / 2) } : null}
          after={level < data.levels ? { level: level + 1, division: 2 * division - 1 } : null}
        />
        {level > 1 && (
          <Turn
            text={t("league.division", { division })}
            before={division > 1 ? { level, division: division - 1 } : null}
            after={division < groupsOf(level) ? { level, division: division + 1 } : null}
          />
        )}
      </nav>
      <div className="long" tabIndex={0} role="region" aria-label={name}><Table league={data} clubId={player.club?.id ?? null} found={found} /></div>
      <Find label={t("rankings.find.club")} missing={missing} onFind={find} />
    </Room>
  );
}
