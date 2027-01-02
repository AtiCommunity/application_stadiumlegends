/** The rankings: everybody, those who arrived in the same season, and the clubs. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ClubRanking, Player, PlayerRanking } from "../../../server/src/api.ts";
import { POSITIONS, type Position } from "../../../server/src/look.ts";
import { Invitation } from "../account/Invitation.tsx";
import { countryName } from "../character/countries.ts";
import { Flag } from "../character/Nationality.tsx";
import { PositionName, Sign } from "../character/PositionChoice.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { clubName } from "../matches/club.ts";
import { Crest } from "../matches/Crest.tsx";
import { Link } from "../navigation.tsx";
import { Find, findClub } from "../rankings/Find.tsx";
import { leagueName } from "../rankings/league.ts";
import { PlayerLink } from "../rankings/PlayerLink.tsx";
import { Room } from "../rankings/Room.tsx";
import { Change, Rival } from "../rankings/Standing.tsx";
import { useLoad } from "../useLoad.ts";
import { useTitle } from "../useTitle.ts";

export type RankingKind = "players" | "season" | "nation" | "clubs";

const PAGE = 50;
const STORAGE_KEY = "stadium:game-characters";

/** Whether the players of the game are shown, remembered by this browser, which may refuse. */
function useGameCharacters(): [shown: boolean, show: (shown: boolean) => void] {
  const [shown, setShown] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) !== "hidden";
    } catch {
      return true;
    }
  });
  return [shown, (next) => {
    // The page being read is not the same one without them.
    history.replaceState({ ...history.state, from: null }, "");
    setShown(next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "shown" : "hidden");
    } catch {
      // The choice then lasts until the reader leaves the rankings.
    }
  }];
}

/** The address of a page, with what the reader asked. */
function address(path: string, asked: Record<string, string | number | null>): string {
  const query = new URLSearchParams(Object.entries(asked).flatMap(([name, value]) => (value === null ? [] : [[name, String(value)]])));
  return query.size > 0 ? `${path}?${query}` : path;
}

/** The reader's row is in sight when the page opens, or the one they searched. */
function useOwnRow() {
  const row = useRef<HTMLLIElement>(null);
  useEffect(() => {
    // Nothing returned: recent browsers answer a promise, which React would take for a clean-up.
    row.current?.scrollIntoView?.({ block: "center" });
  }, []);
  return row;
}

const marks = (you: boolean, found: boolean) => [you && "you", found && "found"].filter(Boolean).join(" ") || undefined;

function PlayerRows({ players, found }: Pick<PlayerRanking, "players" | "found">) {
  const { t, locale } = useLocale();
  const own = useOwnRow();
  const number = new Intl.NumberFormat(locale);
  return (
    <ol className="ranking long">
      {players.map(({ rank, nickname, position, talent, club, fictional, you }) => (
        <li key={rank} ref={(found ? rank === found : you) ? own : undefined} className={marks(you, rank === found)}>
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

function ClubRows({ clubs, yours, found }: Pick<ClubRanking, "clubs" | "yours" | "found">) {
  const { t, locale } = useLocale();
  const own = useOwnRow();
  const number = new Intl.NumberFormat(locale);
  return (
    <ol className="ranking long">
      {clubs.map((club) => (
        <li key={club.id} ref={club.rank === (found ?? yours) ? own : undefined} className={marks(club.rank === yours, club.rank === found)}>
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
  const arrow = (sign: string, name: string, page: number) =>
    <button type="button" className="arrow" aria-label={name} title={name} onClick={() => turn(page)}>{sign}</button>;
  return (
    <nav className="pages" aria-label={t("rankings.pages")}>
      {from > 1 && <button type="button" className="button plain" onClick={() => turn(1)}>{t("rankings.top")}</button>}
      {from > 1 && arrow("◀", t("rankings.before"), Math.max(1, from - PAGE))}
      <p role="status">{t("rankings.range", { from: number.format(from), to: number.format(from + size - 1), total: number.format(total) })}</p>
      {from + PAGE <= total && arrow("▶", t("rankings.after"), from + PAGE)}
      {away && <button type="button" className="button plain" onClick={() => turn(null)}>{t("rankings.mine")}</button>}
    </nav>
  );
}

interface RankingProps<T> {
  path: string;
  asked: Record<string, string | null>;
  /** What to ask the server to find this name. Null: there is none like it. */
  find(text: string): Promise<Record<string, string> | null>;
  label: string;
  children(page: T, footer: (size: number, yours: number | null) => ReactNode): ReactNode;
}

function Ranking<T extends ClubRanking | PlayerRanking>({ path, asked, find, label, children }: RankingProps<T>) {
  const { t } = useLocale();
  // Kept in the history of the browser: coming back from a profile shows the same page.
  const [from, setFrom] = useState<number | null>(() => (history.state as { from?: number } | null)?.from ?? null);
  const turn = (page: number | null) => {
    history.replaceState({ ...history.state, from: page }, "");
    setFrom(page);
    setWanted({});
    setNobody(false);
  };
  const [wanted, setWanted] = useState<Record<string, string>>({});
  const [nobody, setNobody] = useState(false);
  const search = async (text: string) => {
    const next = await find(text);
    setNobody(next === null);
    if (next === null) return false;
    setFrom(null);
    setWanted(next);
    return true;
  };
  const { data, load } = useLoad<T>(address(path, { ...asked, ...wanted, from }));
  if (data === "loading") return <p role="status">{t("rankings.loading")}</p>;
  if (typeof data !== "object") {
    return (
      <>
        <p role="alert">{t("error.unreachable")}</p>
        <button type="button" className="button" onClick={() => void load()}>{t("error.retry")}</button>
      </>
    );
  }
  return children(data, (size, yours) => (
    <Find label={label} missing={nobody || data.found === null} onFind={search}>
      {size > 0 && <Pages from={data.from} total={data.total} size={size} yours={yours} turn={turn} />}
    </Find>
  ));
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

/** One ranking per position, as in the original game, and the one of everybody. */
function Positions({ position, onChange }: { position: Position | null; onChange(position: Position | null): void }) {
  const { t } = useLocale();
  return (
    <div className="by-position" role="group" aria-label={t("position.label")}>
      {[null, ...POSITIONS.toReversed()].map((choice) => (
        <button key={choice} type="button" aria-pressed={choice === position} onClick={() => onChange(choice)}>
          {choice && <Sign position={choice} />} {t(`rankings.position.${choice ?? "all"}`)}
        </button>
      ))}
    </div>
  );
}

function Nation({ asked }: { asked: Record<string, string | null> }) {
  // Kept in the history like the page.
  const [country, setCountry] = useState<string | null>(() => (history.state as { country?: string } | null)?.country ?? null);
  const choose = (chosen: string) => {
    history.replaceState({ ...history.state, country: chosen, from: null }, "");
    setCountry(chosen);
  };
  return <Players key={country} path="/api/rankings/nation" asked={{ country, ...asked }} onCountry={choose} />;
}

function Players({ path, asked, onCountry }: { path: string; asked: Record<string, string | null>; onCountry?(country: string): void }) {
  const { t, locale } = useLocale();
  return (
    <Ranking<PlayerRanking> path={path} asked={asked} label={t("rankings.find.player")} find={async (name) => ({ name })}>
      {({ from, found, you, players, nation }, footer) => (
        <>
          {nation && onCountry && <CountryChoice {...nation} onChange={onCountry} />}
          {you && (
            <p className="standing">
              <span>{t(you.guest ? "rankings.would" : "rankings.rank", { rank: new Intl.NumberFormat(locale).format(you.rank) })} <Change change={you.change} /></span>
              <span><Rival rival={you.rival} /></span>
            </p>
          )}
          {you?.guest && <Invitation />}
          {players.length === 0 ? nation?.country !== null && <p>{t("rankings.empty")}</p> : <PlayerRows key={`${from}.${found}`} players={players} found={found} />}
          {footer(players.length, you && !you.guest ? you.rank : null)}
        </>
      )}
    </Ranking>
  );
}

export function Rankings({ kind, player }: { kind: RankingKind; player: Player }) {
  const { t } = useLocale();
  useTitle(t("rankings.title"));
  const [shown, show] = useGameCharacters();
  const [position, setPosition] = useState<Position | null>(() => (history.state as { position?: Position | null } | null)?.position ?? null);
  const choose = (chosen: Position | null) => {
    history.replaceState({ ...history.state, position: chosen, from: null }, "");
    setPosition(chosen);
  };
  const fictional = shown ? null : "hidden";
  // A new key starts again from the page of the reader.
  const key = `${kind}.${shown}.${position}`;
  return (
    <Room title={t("rankings.title")} text={t(`rankings.${kind}.text`)} current={kind} player={player}>
      <div className="choices">
        {kind !== "clubs" && <Positions position={position} onChange={choose} />}
        <label className="check">
          <input type="checkbox" checked={shown} onChange={(event) => show(event.target.checked)} />
          {t("rankings.show")}
        </label>
      </div>
      {kind === "clubs" ? (
        <Ranking<ClubRanking>
          key={key}
          path="/api/rankings/clubs"
          asked={{ fictional }}
          label={t("rankings.find.club")}
          find={async (text) => {
            const club = await findClub(t, text);
            return club && { club: String(club.id) };
          }}
        >
          {({ from, found, yours, clubs }, footer) => (
            <>
              <ClubRows key={`${from}.${found}`} clubs={clubs} yours={yours} found={found} />
              {footer(clubs.length, yours)}
            </>
          )}
        </Ranking>
      ) : kind === "nation" ? <Nation key={key} asked={{ position, fictional }} /> : <Players key={key} path="/api/rankings/players" asked={{ scope: kind === "season" ? "season" : "all", position, fictional }} />}
    </Room>
  );
}
