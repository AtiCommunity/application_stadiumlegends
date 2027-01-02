/** A player as everybody sees them. */
import type { Profile as ProfileData } from "../../../server/src/api.ts";
import { Nationality } from "../character/Nationality.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { WriteTo } from "../letters/Letters.tsx";
import { Report } from "../moderation/Report.tsx";
import { Fact, Notebook } from "../progress/Notebook.tsx";
import { Sheet } from "../progress/PlayerSheet.tsx";
import { Words } from "../progress/Words.tsx";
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
  const { nickname, position, nationality, passingStyle, tacklingStyle, rank, level, club, record, words } = profile;
  const { t, locale } = useLocale();
  useTitle(nickname);
  return (
    <main className="home profile">
      <Sheet player={profile} seen={profile} />
      <div className="energy popularity"><span>{t("profile.popularity")}{t("sheet.colon")} {t("profile.level", { level })}</span></div>
      <Notebook
        player={profile}
        clubHref={club && `/clubs/${club.id}`}
        league={club?.league}
        level={level}
        record={record}
        rank={rank === null ? t("profile.unranked") : t("rankings.rank", { rank: new Intl.NumberFormat(locale).format(rank) })}
        nationality={nationality ? <Nationality country={nationality} /> : "–"}
        words={words ? <Words words={words} /> : null}
        corner={!own && <WriteTo nickname={nickname} />}
        last={!own && <Report target={{ kind: "player", name: nickname }} />}
      >
        {position !== "goalkeeper" && <Fact name={t("style.label")}>{t(`style.line.${passingStyle}`)}, {t(`style.line.${tacklingStyle}`)}</Fact>}
      </Notebook>
    </main>
  );
}
