/** The table of a league. */
import type { League as LeagueData, Player } from "../../../server/src/api.ts";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { clubName } from "../matches/club.ts";
import { Crest } from "../matches/Crest.tsx";
import { Link } from "../navigation.tsx";
import { leagueName, leaguePath } from "../rankings/league.ts";
import { useLoad } from "../useLoad.ts";
import { useTitle } from "../useTitle.ts";
import { NotFound } from "./NotFound.tsx";
import { Unreachable } from "./Unreachable.tsx";

/** `wide`: left out on a phone. */
const COLUMNS: [name: "played" | "won" | "drawn" | "lost" | "difference" | "points", wide: boolean][] = [
  ["played", false], ["won", true], ["drawn", true], ["lost", true], ["difference", false], ["points", false],
];

function Table({ league: { places }, clubId }: { league: LeagueData; clubId: number }) {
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
          const yours = club?.id === clubId;
          const values = { ...place, difference: signed.format(place.scored - place.conceded) };
          return (
            <tr key={rank} className={[zone, yours && "you"].filter(Boolean).join(" ")}>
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

export function League({ level, division, player }: { level: number; division: number; player: Player }) {
  const { t, locale } = useLocale();
  const { data, load } = useLoad<LeagueData>(`/api/leagues/${level}/${division}`);
  const name = leagueName(t, { level, division });
  useTitle(name);
  if (data === "missing") return <NotFound />;
  if (data === "unreachable") return <Unreachable onRetry={load} />;
  if (data === "loading") return <main aria-busy="true" />;
  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" }).format(new Date(data.endsAt));
  const around = [
    ...(level > 1 ? [{ key: "league.above" as const, level: level - 1, division: Math.ceil(division / 2) }] : []),
    ...(level < data.levels ? [2 * division - 1, 2 * division].map((below) => ({ key: "league.below" as const, level: level + 1, division: below })) : []),
  ];
  const own = player.club.league;
  const elsewhere = own && (own.level !== level || own.division !== division);
  return (
    <main className="clubs rankings">
      <div className="intro">
        <h1>{name}</h1>
        <p className="tagline">{t("league.round", { round: data.round, rounds: data.rounds, day })}</p>
      </div>
      <div className="long" tabIndex={0} role="region" aria-label={name}><Table league={data} clubId={player.club.id} /></div>
      <nav className="pages league-links" aria-label={t("league.others")}>
        {elsewhere && <Link className="button" href={leaguePath(own)}>{t("league.mine")}</Link>}
        {around.map(({ key, ...place }) => <Link key={leaguePath(place)} className="button plain" href={leaguePath(place)}>{t(key, { name: leagueName(t, place) })}</Link>)}
        <Link className="button plain" href="/rankings/clubs">{t("league.all")}</Link>
      </nav>
    </main>
  );
}
