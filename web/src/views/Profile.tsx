/** A player as everybody sees them. */
import type { Profile as ProfileData } from "../../../server/src/api.ts";
import { Character } from "../character/Character.tsx";
import { Nationality } from "../character/Nationality.tsx";
import { PositionName } from "../character/PositionChoice.tsx";
import { Scene } from "../character/Scene.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { clubName } from "../matches/club.ts";
import { Crest } from "../matches/Crest.tsx";
import { shirtOn } from "../matches/shirts.ts";
import { Report } from "../moderation/Report.tsx";
import { Link } from "../navigation.tsx";
import { Career } from "../progress/Career.tsx";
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
  return <Sheet profile={data} own={data.nickname === me} />;
}

function Sheet({ profile: { nickname, look, position, nationality, passingStyle, tacklingStyle, talent, rank, level, club, number: shirt, record, trophies }, own }: { profile: ProfileData; own: boolean }) {
  const { t, locale } = useLocale();
  const number = new Intl.NumberFormat(locale);
  useTitle(nickname);
  return (
    <main className="home profile">
      <h1>{nickname}</h1>
      <div className="identity">
        <Scene>
          <Character look={look} shirt={shirtOn({ club, number: shirt })} label={nickname} />
          <p className="talent-badge">{t("status.talent")} <b>{number.format(talent)}</b></p>
        </Scene>
        <section className="notebook" aria-label={t("home.notebook")}>
          <dl>
            <div><dt>{t("position.label")}</dt><dd><PositionName position={position} /></dd></div>
            {nationality && <div><dt>{t("nationality.label")}</dt><dd><Nationality country={nationality} /></dd></div>}
            {position !== "goalkeeper" && <div><dt>{t("style.label")}</dt><dd>{t(`style.line.${passingStyle}`)}, {t(`style.line.${tacklingStyle}`)}</dd></div>}
            <div><dt>{t("profile.popularity")}</dt><dd>{t("profile.level", { level })}</dd></div>
            <div><dt>{t("home.rank")}</dt><dd>{rank === null ? t("profile.unranked") : t("rankings.rank", { rank: number.format(rank) })}</dd></div>
            <div className="wide"><dt>{t("tab.club")}</dt><dd><Link className="club" href={`/clubs/${club.id}`}><Crest design={club.crest} /> {clubName(t, club)}</Link></dd></div>
            {club.league && <div className="wide"><dt>{t("home.league")}</dt><dd><Link href={leaguePath(club.league)}>{t("home.place", { rank: club.league.rank, name: leagueName(t, club.league) })}</Link></dd></div>}
          </dl>
        </section>
      </div>
      <Career record={record} position={position} />
      <section className="cabinet" aria-labelledby="trophies">
        <h2 id="trophies">{t("profile.trophies")}</h2>
        {trophies.length === 0
          ? <p>{t("profile.none")}</p>
          : <Trophies trophies={trophies}>{({ season }) => t("profile.season", { season })}</Trophies>}
      </section>
      {!own && <Report target={{ kind: "player", name: nickname }} />}
    </main>
  );
}
