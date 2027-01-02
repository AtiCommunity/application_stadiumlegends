/** A player as everybody sees them. */
import type { Profile as ProfileData } from "../../../server/src/api.ts";
import { Nationality } from "../character/Nationality.tsx";
import { PositionName } from "../character/PositionChoice.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { clubName } from "../matches/club.ts";
import { Crest } from "../matches/Crest.tsx";
import { WriteTo } from "../letters/Letters.tsx";
import { Report } from "../moderation/Report.tsx";
import { Link } from "../navigation.tsx";
import { Career } from "../progress/Career.tsx";
import { Sheet } from "../progress/PlayerSheet.tsx";
import { Words } from "../progress/Words.tsx";
import { leagueName, leaguePath } from "../rankings/league.ts";
import { Trophies } from "../rankings/Trophies.tsx";
import { useLoad } from "../useLoad.ts";
import { useTitle } from "../useTitle.ts";
import { NotFound } from "./NotFound.tsx";

export function Profile({ nickname, me }: { nickname: string; me: string }) {
  const { t } = useLocale();
  const { data, load } = useLoad<ProfileData>(`/api/players/${encodeURIComponent(nickname)}`);
  if (data === "missing") return <NotFound />;
  if (data === "loading") return <main className="home" aria-busy="true" />;
  if (data === "unreachable") {
    return (
      <main className="page">
        <p role="alert">{t("error.unreachable")}</p>
        <button type="button" className="button" onClick={() => void load()}>{t("error.retry")}</button>
      </main>
    );
  }
  return <Seen profile={data} own={data.nickname === me} />;
}

/** Laid out like the reader's own screen: the sheet, then the notebook. */
function Seen({ profile, own }: { profile: ProfileData; own: boolean }) {
  const { nickname, position, nationality, passingStyle, tacklingStyle, rank, level, club, record, trophies, words } = profile;
  const { t, locale } = useLocale();
  useTitle(nickname);
  return (
    <main className="home profile">
      <Sheet player={profile} seen={profile} />
      <div className="energy popularity"><span>{t("profile.popularity")}{t("sheet.colon")} {t("profile.level", { level })}</span></div>
      <section className="notebook open-book" aria-label={t("home.notebook")}>
        <div className="leaflet">
          <div className="who">
            <h1>{nickname}</h1>
            {words && <Words words={words} />}
          </div>
          <dl>
            <div><dt>{t("tab.club")}</dt><dd><Link className="club" href={`/clubs/${club.id}`}><Crest design={club.crest} /> {clubName(t, club)}</Link></dd></div>
            {club.league && <div><dt>{t("home.league")}</dt><dd><Link href={leaguePath(club.league)}>{t("home.place", { rank: club.league.rank, name: leagueName(t, club.league) })}</Link></dd></div>}
            <div><dt>{t("position.label")}</dt><dd><PositionName position={position} /></dd></div>
            {nationality && <div><dt>{t("nationality.label")}</dt><dd><Nationality country={nationality} /></dd></div>}
            {position !== "goalkeeper" && <div><dt>{t("style.label")}</dt><dd>{t(`style.line.${passingStyle}`)}, {t(`style.line.${tacklingStyle}`)}</dd></div>}
          </dl>
        </div>
        <div className="leaflet">
          <div className="place-of">
            <p>{t("home.rank")} <b>{rank === null ? t("profile.unranked") : t("rankings.rank", { rank: new Intl.NumberFormat(locale).format(rank) })}</b></p>
            {!own && <WriteTo nickname={nickname} />}
          </div>
          <Career record={record} position={position} />
          <section className="won" aria-labelledby="trophies">
            <h2 id="trophies">{t("profile.trophies")}</h2>
            {trophies.length === 0
              ? <p>{t("profile.none")}</p>
              : <Trophies trophies={trophies}>{({ season }) => t("profile.season", { season })}</Trophies>}
          </section>
          {!own && <Report target={{ kind: "player", name: nickname }} />}
        </div>
      </section>
    </main>
  );
}
