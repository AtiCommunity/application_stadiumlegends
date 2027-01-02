/** The notebook of a player, open on two pages held by rings: who they are on the left, what they have done on the right. The reader's own, or another player's. */
import { useState, type ReactNode, type Ref } from "react";
import type { CareerRecord, ClubCard, Player, PlayerMatch, Profile } from "../../../server/src/api.ts";
import { PositionName } from "../character/PositionChoice.tsx";
import { MatchList } from "../clubs/Results.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { clubName } from "../matches/club.ts";
import { Crest } from "../matches/Crest.tsx";
import { Link } from "../navigation.tsx";
import { Popup } from "../Popup.tsx";
import { leagueName, leaguePath } from "../rankings/league.ts";
import { Trophies } from "../rankings/Trophies.tsx";
import { useLoad } from "../useLoad.ts";
import { Career } from "./Career.tsx";
import { fameOf } from "./fame.ts";

/** One fact: its name on the left of the line, what it says on the right. */
export const Fact = ({ name, className, children }: { name: string; className?: string; children: ReactNode }) => <div className={className}><dt>{name}</dt><dd>{children}</dd></div>;

interface NotebookProps {
  player: Player;
  /** Where pressing the club leads. Null: nowhere, they have none. */
  clubHref: string | null;
  league: ClubCard["league"] | undefined;
  /** Null while it is not known yet, as the record. */
  level: number | null;
  record: CareerRecord | null;
  /** Their place among all the players. */
  rank: ReactNode;
  nationality: ReactNode;
  /** More lines at the end of the left page. */
  children?: ReactNode;
  words: ReactNode;
  /** In the corner of the right page. */
  corner?: ReactNode;
  /** Before the buttons that open the trophies and the matches. */
  foot?: ReactNode;
  /** And after them. */
  last?: ReactNode;
  title?: Ref<HTMLHeadingElement>;
  /** For a player of the game, who has no career: what the right page says instead. */
  instead?: { fame: string; title: string; figures: ReactNode };
}

export function Notebook({ player, clubHref, league, level, record, rank, nationality, children, words, corner, foot, last, title, instead }: NotebookProps) {
  const { t } = useLocale();
  const { nickname, club, position } = player;
  return (
    <section className="notebook" aria-label={t("home.notebook")}>
      <div className="folio">
        <div className="band">
          <span>{t("notebook.player")}</span>
          <h1 ref={title} tabIndex={-1}>{nickname}</h1>
        </div>
        <p className="fame">{instead ? instead.fame : level !== null && <><b>{t("profile.level", { level })}</b> · {t(fameOf(level))}</>}</p>
        <dl>
          <Fact name={t("position.label")}><PositionName position={position} /></Fact>
          <Fact name={t("tab.club")}>{clubHref === null ? t("club.none") : <Link className="club" href={clubHref}>{club ? <>{clubName(t, club)} <Crest design={club.crest} /></> : t("club.none")}</Link>}</Fact>
          {league && <Fact name={t("home.league")}><Link href={leaguePath(league)}>{t("home.place", { rank: league.rank, name: leagueName(t, league) })}</Link></Fact>}
          {rank && <Fact name={t("home.rank")}>{rank}</Fact>}
          <Fact name={t("nationality.label")}>{nationality}</Fact>
          {children}
        </dl>
      </div>
      <div className="folio">
        <div className="band">
          <h2>{instead?.title ?? t("career.title")}</h2>
          {corner}
        </div>
        <div className="own-words">{words}</div>
        {instead ? instead.figures : record && <Career record={record} />}
        {!instead && (
          <div className="foot">
            {foot}
            <More nickname={nickname} />
            {last}
          </div>
        )}
      </div>
    </section>
  );
}

/** What has more to show than a page holds. */
function More({ nickname }: { nickname: string }) {
  const { t } = useLocale();
  const [open, setOpen] = useState<"trophies" | "matches" | null>(null);
  const close = () => setOpen(null);
  return (
    <>
      <button type="button" className="button" onClick={() => setOpen("trophies")}>{t("notebook.trophies")}</button>
      <button type="button" className="button" onClick={() => setOpen("matches")}>{t("notebook.matches")}</button>
      {open === "trophies" && <Popup small title={t("profile.trophies")} onClose={close}><Won nickname={nickname} /></Popup>}
      {open === "matches" && <Popup small title={t("notebook.matches")} onClose={close}><Matches nickname={nickname} /></Popup>}
    </>
  );
}

/** Asked when the window opens: what a season just brought is there. */
function Won({ nickname }: { nickname: string }) {
  const { t } = useLocale();
  const { data } = useLoad<Profile>(`/api/players/${encodeURIComponent(nickname)}`);
  if (data === "loading") return <p aria-busy="true" />;
  if (typeof data === "string") return <p role="alert">{t("error.unreachable")}</p>;
  if (data.trophies.length === 0) return <p>{t("profile.none")}</p>;
  return <div className="past"><Trophies trophies={data.trophies}>{({ season }) => t("profile.season", { season })}</Trophies></div>;
}

function Matches({ nickname }: { nickname: string }) {
  const { t, locale } = useLocale();
  const { data } = useLoad<{ matches: PlayerMatch[] }>(`/api/players/${encodeURIComponent(nickname)}/matches`);
  if (data === "loading") return <p aria-busy="true" />;
  if (typeof data === "string") return <p role="alert">{t("error.unreachable")}</p>;
  if (data.matches.length === 0) return <p>{t("notebook.matches.none")}</p>;
  const grade = new Intl.NumberFormat(locale);
  return <div className="results past"><MatchList results={data.matches}>{(match) => t("notebook.grade", { grade: grade.format(match.grade) })}</MatchList></div>;
}
