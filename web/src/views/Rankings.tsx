/** The rankings: everybody, those who arrived in the same season, and the clubs. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ClubRanking, Player, PlayerRanking } from "../../../server/src/api.ts";
import { Invitation } from "../account/Invitation.tsx";
import { countryName } from "../character/countries.ts";
import { Flag } from "../character/Nationality.tsx";
import { PositionName } from "../character/PositionChoice.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { clubName } from "../matches/club.ts";
import { Crest } from "../matches/Crest.tsx";
import { Link } from "../navigation.tsx";
import { leagueName } from "../rankings/league.ts";
import { PlayerLink } from "../rankings/PlayerLink.tsx";
import { Room } from "../rankings/Room.tsx";
import { Change, Rival } from "../rankings/Standing.tsx";
import { useLoad } from "../useLoad.ts";
import { useTitle } from "../useTitle.ts";

export type RankingKind = "players" | "season" | "nation" | "clubs";

const PAGE = 50;

/** The reader's row is in sight when the page opens. */
function useOwnRow() {
  const row = useRef<HTMLLIElement>(null);
  useEffect(() => {
    // Nothing returned: recent browsers answer a promise, which React would take for a clean-up.
    row.current?.scrollIntoView?.({ block: "center" });
  }, []);
  return row;
}

function PlayerRows({ players }: Pick<PlayerRanking, "players">) {
  const { t, locale } = useLocale();
  const own = useOwnRow();
  const number = new Intl.NumberFormat(locale);
  return (
    <ol className="ranking long">
      {players.map(({ rank, nickname, position, talent, club, fictional, you }) => (
        <li key={rank} ref={you ? own : undefined} className={you ? "you" : undefined}>
          <span className="rank">{number.format(rank)}</span>
          <Crest design={club.crest} />
          <span className="name">
            {fictional ? <strong>{nickname}</strong> : <PlayerLink nickname={nickname} />}
            <small>
              <PositionName position={position} /> <span>{clubName(t, club)}</span>
              {you && <b className="role">{t("rankings.you")}</b>}
              {fictional && <em>{t("rankings.fictional")}</em>}
            </small>
          </span>
          <b className="talent">{number.format(talent)}<span className="unseen"> {t("status.talent")}</span></b>
        </li>
      ))}
    </ol>
  );
}

function ClubRows({ clubs, yours }: Pick<ClubRanking, "clubs" | "yours">) {
  const { t, locale } = useLocale();
  const own = useOwnRow();
  const number = new Intl.NumberFormat(locale);
  return (
    <ol className="ranking long">
      {clubs.map((club) => (
        <li key={club.id} ref={club.rank === yours ? own : undefined} className={club.rank === yours ? "you" : undefined}>
          <span className="rank">{number.format(club.rank)}</span>
          <Crest design={club.crest} />
          <span className="name">
            <Link href={`/clubs/${club.id}`}>{clubName(t, club)}</Link>
            <small>
              {club.league && <span>{leagueName(t, club.league)}</span>}
              {club.rank === yours && <b className="role">{t("rankings.yourClub")}</b>}
              {club.game !== null && <em>{t("clubs.gameRun")}</em>}
            </small>
          </span>
          <b className="talent">{t("league.score", { points: club.points })}</b>
        </li>
      ))}
    </ol>
  );
}

function Pages({ from, total, size, yours, turn }: { from: number; total: number; size: number; yours: number | null; turn(from: number | null): void }) {
  const { t, locale } = useLocale();
  const number = new Intl.NumberFormat(locale);
  const away = yours !== null && (yours < from || yours >= from + PAGE);
  return (
    <nav className="pages" aria-label={t("rankings.pages")}>
      <p role="status">{t("rankings.range", { from: number.format(from), to: number.format(from + size - 1), total: number.format(total) })}</p>
      <div className="actions">
        {from > 1 && <button type="button" className="button plain" onClick={() => turn(1)}>{t("rankings.top")}</button>}
        {from > 1 && <button type="button" className="button plain" onClick={() => turn(Math.max(1, from - PAGE))}>{t("rankings.before")}</button>}
        {from + PAGE <= total && <button type="button" className="button plain" onClick={() => turn(from + PAGE)}>{t("rankings.after")}</button>}
        {away && <button type="button" className="button plain" onClick={() => turn(null)}>{t("rankings.mine")}</button>}
      </div>
    </nav>
  );
}

function Ranking<T extends ClubRanking | PlayerRanking>({ path, children }: { path: string; children(page: T, turn: (from: number | null) => void): ReactNode }) {
  const { t } = useLocale();
  // Kept in the history of the browser: coming back from a profile shows the same page.
  const [from, setFrom] = useState<number | null>(() => (history.state as { from?: number } | null)?.from ?? null);
  const turn = (page: number | null) => {
    history.replaceState({ ...history.state, from: page }, "");
    setFrom(page);
  };
  const { data, load } = useLoad<T>(from === null ? path : `${path}${path.includes("?") ? "&" : "?"}from=${from}`);
  if (data === "loading") return <p role="status">{t("rankings.loading")}</p>;
  if (typeof data !== "object") {
    return (
      <>
        <p role="alert">{t("error.unreachable")}</p>
        <button type="button" className="button" onClick={() => void load()}>{t("error.retry")}</button>
      </>
    );
  }
  return children(data, turn);
}

/** The countries that have someone in the ranking, and the one being read. */
function CountryChoice({ country, countries, onChange }: NonNullable<PlayerRanking["nation"]> & { onChange(country: string): void }) {
  const { t, locale } = useLocale();
  const listed = country === null || countries.some(({ code }) => code === country) ? countries : [...countries, { code: country, players: 0 }];
  const named = listed.map(({ code, players }) => ({ code, players, name: countryName(code, locale) })).toSorted((a, b) => a.name.localeCompare(b.name, locale));
  return (
    <>
      {country === null && <p>{t("rankings.nation.none")} <Link href="/look">{t("nationality.choose")}</Link></p>}
      <div className="field">
        <label htmlFor="country">{t("nationality.label")}</label>
        <div className="country">
          {country && <Flag country={country} />}
          <select id="country" value={country ?? ""} onChange={(event) => onChange(event.target.value)}>
            {country === null && <option value="" disabled>{t("nationality.choose")}</option>}
            {named.map(({ code, name, players }) => <option key={code} value={code}>{t("rankings.nation.count", { country: name, players })}</option>)}
          </select>
        </div>
      </div>
    </>
  );
}

function Nation() {
  // Kept in the history like the page.
  const [country, setCountry] = useState<string | null>(() => (history.state as { country?: string } | null)?.country ?? null);
  const choose = (chosen: string) => {
    history.replaceState({ ...history.state, country: chosen, from: null }, "");
    setCountry(chosen);
  };
  return <Players key={country} path={`/api/rankings/nation${country ? `?country=${country}` : ""}`} onCountry={choose} />;
}

function Players({ path, onCountry }: { path: string; onCountry?(country: string): void }) {
  const { t, locale } = useLocale();
  return (
    <Ranking<PlayerRanking> path={path}>
      {({ from, total, you, players, nation }, turn) => {
        const pages = <Pages from={from} total={total} size={players.length} yours={you && !you.guest ? you.rank : null} turn={turn} />;
        return (
          <>
            {nation && onCountry && <CountryChoice {...nation} onChange={onCountry} />}
            {you && (
              <p className="standing">
                <span>{t(you.guest ? "rankings.would" : "rankings.rank", { rank: new Intl.NumberFormat(locale).format(you.rank) })} <Change change={you.change} /></span>
                <span><Rival rival={you.rival} /></span>
              </p>
            )}
            {you?.guest && <Invitation />}
            {players.length === 0 ? nation?.country !== null && <p>{t("rankings.empty")}</p> : <PlayerRows key={from} players={players} />}
            {players.length > 0 && pages}
          </>
        );
      }}
    </Ranking>
  );
}

export function Rankings({ kind, player }: { kind: RankingKind; player: Player }) {
  const { t } = useLocale();
  useTitle(t("rankings.title"));
  return (
    <Room title={t("rankings.title")} text={t(`rankings.${kind}.text`)} current={kind} player={player}>
      {kind === "clubs" ? (
        <Ranking<ClubRanking> path="/api/rankings/clubs">
          {({ from, total, yours, clubs }, turn) => (
            <>
              <ClubRows key={from} clubs={clubs} yours={yours} />
              <Pages from={from} total={total} size={clubs.length} yours={yours} turn={turn} />
            </>
          )}
        </Ranking>
      ) : kind === "nation" ? <Nation /> : <Players key={kind} path={`/api/rankings/players?scope=${kind === "season" ? "season" : "all"}`} />}
    </Room>
  );
}
