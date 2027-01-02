/** A player as everybody sees them. */
import type { ReactNode } from "react";
import type { Character, Profile as ProfileData } from "../../../server/src/api.ts";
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
  return <Opened<ProfileData> path={`/api/players/${encodeURIComponent(nickname)}`}>{(profile) => <Seen profile={profile} own={profile.nickname === me} />}</Opened>;
}

/** A player of the game, known by their place in a club. */
export function GameCharacter({ club, place }: { club: number; place: number }) {
  return <Opened<Character> path={`/api/characters/${club}/${place}`}>{(character) => <Invented character={character} place={place} />}</Opened>;
}

function Opened<T extends object>({ path, children }: { path: string; children(data: T): ReactNode }) {
  const { t } = useLocale();
  const { data, load } = useLoad<T>(path);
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
  return children(data as T);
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

/** What they say of themselves: one line for a few places, always the same for the same one. */
const WORDS = ["character.words.0", "character.words.1", "character.words.2", "character.words.3"] as const;

/** The same page for a player of the game, without what only a person has: a popularity, a career, a letter box. */
function Invented({ character, place }: { character: Character; place: number }) {
  const { nickname, position, nationality, passingStyle, tacklingStyle, rank, club, season } = character;
  const { t, locale } = useLocale();
  useTitle(nickname);
  const number = new Intl.NumberFormat(locale);
  return (
    <main className="home profile">
      <Sheet player={character} seen={{ ...character, level: 1 }} />
      <div className="energy popularity"><span>{t("rankings.fictional")}</span></div>
      <Notebook
        player={character}
        clubHref={`/clubs/${club.id}`}
        league={club.league}
        level={null}
        record={null}
        rank={rank === null ? t("profile.unranked") : t("rankings.rank", { rank: number.format(rank) })}
        nationality={nationality ? <Nationality country={nationality} /> : "–"}
        words={<Words words={t(WORDS[place % WORDS.length]!)} />}
        instead={{
          fame: t("character.fame"),
          title: t("character.season"),
          figures: season && (
            <dl className="career">
              {(["played", "won", "drawn", "lost", "scored", "conceded"] as const).map((figure) => <div key={figure}><dt>{t(`character.${figure}`)}</dt><dd>{number.format(season[figure])}</dd></div>)}
            </dl>
          ),
        }}
      >
        {position !== "goalkeeper" && <Fact name={t("style.label")}>{t(`style.line.${passingStyle}`)}, {t(`style.line.${tacklingStyle}`)}</Fact>}
      </Notebook>
    </main>
  );
}
