import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { Player } from "../../../server/src/api.ts";
import { Invitation } from "../account/Invitation.tsx";
import { PositionName } from "../character/PositionChoice.tsx";
import { Nationality } from "../character/Nationality.tsx";
import { Help } from "../Help.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { clubName } from "../matches/club.ts";
import { Crest } from "../matches/Crest.tsx";
import { goBack, Link } from "../navigation.tsx";
import { PlayingStyle } from "../progress/PlayingStyle.tsx";
import { Countdown } from "../progress/Countdown.tsx";
import { Daily } from "../progress/Daily.tsx";
import { PlayerSheet } from "../progress/PlayerSheet.tsx";
import { OwnWords } from "../progress/Words.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { leagueName, leaguePath } from "../rankings/league.ts";
import { SeasonEnd } from "../rankings/SeasonEnd.tsx";
import { Change, Rival } from "../rankings/Standing.tsx";
import { useTitle } from "../useTitle.ts";
import { OwnWardrobe, type Side } from "./Wardrobe.tsx";

/** The player, and what there is to know in a notebook. `side`: what the address opens above it. */
export function Home({ player, guest, side }: { player: Player; guest: boolean; side?: Side }) {
  const { t, locale } = useLocale();
  const { known, daily, closeDaily, trophies, closeTrophies } = useProgress();
  const title = useRef<HTMLHeadingElement>(null);
  const [pressed, setPressed] = useState<Side | null>(null);
  const open = side ?? pressed;
  const shut = () => (side ? goBack("/") : setPressed(null));
  useTitle();
  const progress = typeof known === "object" ? known.progress : null;
  const match = progress?.match;
  const standing = progress?.standing;
  const league = progress?.league;
  const close = () => {
    // One thing at a time: the season first.
    // The notebook has to be back before its title takes the focus.
    flushSync(trophies.length > 0 ? closeTrophies : closeDaily);
    title.current?.focus();
  };
  return (
    <main className="home changing-room">
      {trophies.length > 0 ? <SeasonEnd trophies={trophies} onClose={close} /> : daily && <Daily daily={daily} onClose={close} />}
      {/* As in the shops, so that the sheet stays in place from one to the other. */}
      <div className="intro">
        <p className="place-name">{t("home.room")}</p>
        <p className="tagline">{t("home.room.text")}</p>
      </div>
      <PlayerSheet player={player} onLocker={() => setPressed("gear")} onLooks={() => setPressed("looks")} />
      {progress && <Popularity {...progress.popularity} />}
      <section className="notebook open-book" aria-label={t("home.notebook")}>
        {/* Who the player is, then how it goes. */}
        <div className="leaflet">
          <div className="who">
            <h1 ref={title} tabIndex={-1}>{player.nickname}</h1>
            <OwnWords player={player} />
          </div>
          <dl>
            <div><dt>{t("tab.club")}</dt><dd><Link className="club" href="/club"><Crest design={player.club.crest} /> {clubName(t, player.club)}</Link></dd></div>
            {league && <div><dt>{t("home.league")}</dt><dd><Link href={leaguePath(league)}>{t("home.place", { rank: league.rank, name: leagueName(t, league) })}</Link></dd></div>}
            <div><dt>{t("position.label")}</dt><dd><PositionName position={player.position} /></dd></div>
            <div><dt>{t("nationality.label")}</dt><dd>{player.nationality ? <Nationality country={player.nationality} /> : <Link href="/look">{t("nationality.choose")}</Link>}</dd></div>
            <PlayingStyle player={player} />
          </dl>
        </div>
        <div className="leaflet">
          {progress && (
            <dl>
              {standing && (
                <div>
                  <dt>{t("home.rank")}</dt>
                  <dd>
                    <Link href="/rankings">{t(standing.guest ? "rankings.would" : "rankings.rank", { rank: new Intl.NumberFormat(locale).format(standing.rank) })}</Link>{" "}
                    <Change change={standing.change} />
                  </dd>
                </div>
              )}
              {standing && <div><dt>{t("home.rival")}</dt><dd><Rival rival={standing.rival} /></dd></div>}
              <div><dt>{t("home.record")}</dt><dd><Link href={`/players/${encodeURIComponent(player.nickname)}`}>{t("home.record.line", { won: progress.record.won, drawn: progress.record.drawn, lost: progress.record.lost })}</Link></dd></div>
            </dl>
          )}
          <div className="next">
            {typeof known === "object" && match?.settled !== false && (
              <p className="kick-off"><span>{t("home.kickOff")}</span> <Countdown end={known.progress.nextMatch.at} ahead={known.ahead} /></p>
            )}
            {progress && match?.settled !== false && (
              <p className="opponent">
                {progress.nextMatch.opponent && <><Crest design={progress.nextMatch.opponent.crest} /> {t("home.opponent", { club: clubName(t, progress.nextMatch.opponent) })}</>}
                {!progress.nextMatch.league && t("home.friendly")}
              </p>
            )}
            {match && <Link className="button" href={`/match/${match.id}`}>{t(match.settled ? "home.match.report" : "home.match.live")}</Link>}
          </div>
        </div>
      </section>
      {guest && <Invitation />}
      {open && <OwnWardrobe key={open} player={player} first={open} onClose={shut} />}
    </main>
  );
}

function Popularity({ level, points, next }: { level: number; points: number; next: number }) {
  const { t } = useLocale();
  return (
    <Help name={t("help.popularity.name")} className="energy popularity" text={<p>{t("help.popularity", { left: next - points })}</p>}>
      <svg viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true">
        <rect width={(100 * points) / next} height="1" fill="#1f8f8a" />
      </svg>
      <span>{t("home.popularity", { level, points, next })}</span>
    </Help>
  );
}
