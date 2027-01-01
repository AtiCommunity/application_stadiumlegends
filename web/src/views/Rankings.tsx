/** The rankings: everybody, those who arrived in the same season, and the clubs. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ClubRanking, Player, PlayerRanking } from "../../../server/src/api.ts";
import { Invitation } from "../account/Invitation.tsx";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { clubName } from "../matches/club.ts";
import { Crest } from "../matches/Crest.tsx";
import { Link } from "../navigation.tsx";
import { leagueName, leaguePath } from "../rankings/league.ts";
import { PlayerLink } from "../rankings/PlayerLink.tsx";
import { Change, Rival } from "../rankings/Standing.tsx";
import { useLoad } from "../useLoad.ts";
import { useTitle } from "../useTitle.ts";

export type RankingKind = "players" | "season" | "clubs";

const PAGE = 50;
const KINDS: [kind: RankingKind, href: string, name: MessageKey][] = [
  ["players", "/rankings", "rankings.players"], ["season", "/rankings/season", "rankings.season"], ["clubs", "/rankings/clubs", "rankings.clubs"],
];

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
    <ol className="ranking">
      {players.map(({ rank, nickname, position, talent, club, fictional, you }) => (
        <li key={rank} ref={you ? own : undefined} className={you ? "you" : undefined}>
          <span className="rank">{number.format(rank)}</span>
          <Crest design={club.crest} />
          <span className="name">
            {fictional ? <strong>{nickname}</strong> : <PlayerLink nickname={nickname} />}
            <small>
              {t(`position.${position}`)} <span>{clubName(t, club)}</span>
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
    <ol className="ranking">
      {clubs.map((club) => (
        <li key={club.id} ref={club.rank === yours ? own : undefined} className={club.rank === yours ? "you" : undefined}>
          <span className="rank">{number.format(club.rank)}</span>
          <Crest design={club.crest} />
          <span className="name">
            <Link href={`/clubs/${club.id}`}>{clubName(t, club)}</Link>
            <small>
              {club.league && <Link href={leaguePath(club.league)}>{leagueName(t, club.league)}</Link>}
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
    history.replaceState({ from: page }, "");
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

function Players({ scope }: { scope: "all" | "season" }) {
  const { t, locale } = useLocale();
  return (
    <Ranking<PlayerRanking> path={`/api/rankings/players?scope=${scope}`}>
      {({ from, total, you, players }, turn) => {
        const pages = <Pages from={from} total={total} size={players.length} yours={you && !you.guest ? you.rank : null} turn={turn} />;
        return (
          <>
            {you && (
              <p className="standing">
                <span>{t(you.guest ? "rankings.would" : "rankings.rank", { rank: new Intl.NumberFormat(locale).format(you.rank) })} <Change change={you.change} /></span>
                <span><Rival rival={you.rival} /></span>
              </p>
            )}
            {you?.guest && <Invitation />}
            {players.length === 0 ? <p>{t("rankings.empty")}</p> : <PlayerRows key={from} players={players} />}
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
  const { league } = player.club;
  return (
    <main className="clubs rankings">
      <div className="intro">
        <h1>{t("rankings.title")}</h1>
        <p className="tagline">{t(`rankings.${kind}.text`)}</p>
      </div>
      <nav className="folders" aria-label={t("rankings.title")}>
        {KINDS.map(([name, href, label]) => <Link key={name} href={href} aria-current={name === kind ? "page" : undefined}>{t(label)}</Link>)}
      </nav>
      {kind === "clubs" ? (
        <>
          {league && <Link className="button" href={leaguePath(league)}>{t("league.mine")}</Link>}
          <Ranking<ClubRanking> path="/api/rankings/clubs">
            {({ from, total, yours, clubs }, turn) => (
              <>
                <ClubRows key={from} clubs={clubs} yours={yours} />
                <Pages from={from} total={total} size={clubs.length} yours={yours} turn={turn} />
              </>
            )}
          </Ranking>
        </>
      ) : <Players key={kind} scope={kind === "season" ? "season" : "all"} />}
    </main>
  );
}
