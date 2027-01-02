import { useCallback, useEffect, useState, type SyntheticEvent } from "react";
import type { ClubList } from "../../../server/src/api.ts";
import { SideScene } from "../character/SideScene.tsx";
import { ClubRow } from "../clubs/ClubRow.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { clubName } from "../matches/club.ts";
import { Link } from "../navigation.tsx";
import { plain } from "../rankings/Find.tsx";
import { call } from "../session/api.ts";
import { useTitle } from "../useTitle.ts";

/** Before the rest is asked for. */
const SHOWN = 8;

/** Finds a club. Those run by the game have a name per language: the site looks for them itself. */
export function Clubs() {
  const { t } = useLocale();
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [list, setList] = useState<ClubList | "loading" | "unreachable">("loading");
  const [all, showAll] = useState(false);
  useTitle(t("clubs.title"));

  const load = useCallback(async (words: string) => {
    try {
      setList(await call<ClubList>("GET", `/api/clubs${words && `?search=${encodeURIComponent(words)}`}`));
      setSearch(words);
    } catch {
      setList("unreachable");
    }
  }, []);
  useEffect(() => {
    void load("");
  }, [load]);

  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    void load(typed);
  };
  const known = typeof list === "object" ? list : null;
  const gameRun = known?.gameRun.filter((club) => plain(clubName(t, club)).includes(plain(search))) ?? [];
  const shown = all || search ? gameRun : gameRun.slice(0, SHOWN);

  return (
    <main className="clubs">
      <SideScene crests={known ? [...known.clubs, ...known.gameRun].slice(0, 2).map(({ crest }) => crest) : []} />
      <div className="intro">
        <h1>{t("clubs.title")}</h1>
        <p className="tagline">{t("clubs.text")}</p>
      </div>
      <form className="search" role="search" onSubmit={submit}>
        <div className="field">
          <label htmlFor="search">{t("clubs.search")}</label>
          <input id="search" type="search" value={typed} maxLength={100} onChange={(event) => setTyped(event.target.value)} />
        </div>
        <button type="submit" className="button">{t("clubs.submit")}</button>
      </form>
      {list === "unreachable" && (
        <>
          <p role="alert">{t("error.unreachable")}</p>
          <button type="button" className="button" onClick={() => void load(typed)}>{t("error.retry")}</button>
        </>
      )}
      {known && (
        <>
          <div className="long">
            {known.clubs.length > 0 && (
              <section aria-labelledby="players-clubs">
                <h2 id="players-clubs">{t("clubs.players")}</h2>
                <ul className="club-list">{known.clubs.map((club) => <ClubRow key={club.id} club={club} />)}</ul>
              </section>
            )}
            {known.clubs.length === 0 && gameRun.length === 0 && <p role="status">{t("clubs.none")}</p>}
            {gameRun.length > 0 && (
              <section aria-labelledby="game-clubs">
                <h2 id="game-clubs">{t("clubs.game")}</h2>
                <p className="hint">{t("clubs.game.text")}</p>
                <ul className="club-list">{shown.map((club) => <ClubRow key={club.id} club={club} />)}</ul>
                {shown.length < gameRun.length && (
                  <button type="button" className="button plain" onClick={() => showAll(true)}>{t("clubs.all", { count: gameRun.length })}</button>
                )}
              </section>
            )}
          </div>
          <Link className="button plain" href="/clubs/new">{t("found.title")}</Link>
        </>
      )}
    </main>
  );
}
