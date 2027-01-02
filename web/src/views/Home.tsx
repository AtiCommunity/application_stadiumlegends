import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { NextMatch, Player } from "../../../server/src/api.ts";
import { Invitation } from "../account/Invitation.tsx";
import { Nationality } from "../character/Nationality.tsx";
import { Help } from "../Help.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { clubName } from "../matches/club.ts";
import { Crest } from "../matches/Crest.tsx";
import { goBack, Link } from "../navigation.tsx";
import { Fact, Notebook } from "../progress/Notebook.tsx";
import { PlayingStyle } from "../progress/PlayingStyle.tsx";
import { Countdown } from "../progress/Countdown.tsx";
import { PlayerSheet } from "../progress/PlayerSheet.tsx";
import { OwnWords } from "../progress/Words.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { SeasonEnd } from "../rankings/SeasonEnd.tsx";
import { Change } from "../rankings/Standing.tsx";
import { useTitle } from "../useTitle.ts";
import { OwnWardrobe, type Side } from "./Wardrobe.tsx";

/** The player, and what there is to know in a notebook. `side`: what the address opens above it. */
export function Home({ player, guest, side }: { player: Player; guest: boolean; side?: Side }) {
  const { t, locale } = useLocale();
  const { known, trophies, closeTrophies } = useProgress();
  const title = useRef<HTMLHeadingElement>(null);
  const [pressed, setPressed] = useState<Side | null>(null);
  const open = side ?? pressed;
  const shut = () => (side ? goBack("/") : setPressed(null));
  useTitle();
  const progress = typeof known === "object" ? known.progress : null;
  const match = progress?.match;
  const standing = progress?.standing;
  const close = () => {
    // The notebook has to be back before its title takes the focus.
    flushSync(closeTrophies);
    title.current?.focus();
  };
  return (
    <main className="home changing-room">
      {trophies.length > 0 && <SeasonEnd trophies={trophies} onClose={close} />}
      {/* As in the shops, so that the sheet stays in place from one to the other. */}
      <div className="intro">
        <p className="place-name">{t("home.room")}</p>
        <p className="tagline">{t("home.room.text")}</p>
      </div>
      <PlayerSheet player={player} onLocker={() => setPressed("gear")} onLooks={() => setPressed("looks")} />
      {progress && <Popularity {...progress.popularity} />}
      <Notebook
        player={player}
        clubHref="/club"
        league={player.club && progress?.league}
        level={progress?.popularity.level ?? null}
        record={progress?.record ?? null}
        rank={standing && (
          <>
            <Link href="/rankings">{t(standing.guest ? "rankings.would" : "rankings.rank", { rank: new Intl.NumberFormat(locale).format(standing.rank) })}</Link>{" "}
            <Change change={standing.change} />
          </>
        )}
        nationality={player.nationality ? <Nationality country={player.nationality} /> : <Link href="/look">{t("nationality.choose")}</Link>}
        words={<OwnWords player={player} />}
        foot={match?.settled && <Link className="button" href={`/match/${match.id}`}>{t("home.match.report")}</Link>}
        title={title}
      >
        <PlayingStyle player={player} />
        {typeof known === "object" && match?.settled !== false && player.club && known.progress.nextMatch && (
          <Fact name={t("notebook.next")} className="soonest">
            <NextOpponent match={known.progress.nextMatch} /> <Countdown end={known.progress.nextMatch.at} ahead={known.ahead} />
          </Fact>
        )}
        {match?.settled === false && <Fact name={t("notebook.now")} className="soonest"><Link href={`/match/${match.id}`}>{t("home.match.live")}</Link></Fact>}
      </Notebook>
      {guest && <Invitation />}
      {open && <OwnWardrobe key={open} player={player} first={open} onClose={shut} />}
    </main>
  );
}

function NextOpponent({ match: { opponent, league } }: { match: NextMatch }) {
  const { t } = useLocale();
  if (opponent) return <span className="next-opponent">{clubName(t, opponent)} <Crest design={opponent.crest} /></span>;
  return league ? null : <span>{t("match.friendly")}</span>;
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
