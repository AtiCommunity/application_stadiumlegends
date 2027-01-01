import type { Player } from "../../../server/src/api.ts";
import { Invitation } from "../account/Invitation.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { clubName } from "../matches/club.ts";
import { Crest } from "../matches/Crest.tsx";
import { Link } from "../navigation.tsx";
import { Countdown } from "../progress/Countdown.tsx";
import { PlayerSheet } from "../progress/PlayerSheet.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { useTitle } from "../useTitle.ts";

/** The player, and what there is to know in a notebook. */
export function Home({ player, guest }: { player: Player; guest: boolean }) {
  const { t } = useLocale();
  const { known } = useProgress();
  useTitle();
  const progress = typeof known === "object" ? known.progress : null;
  const match = progress?.match;
  return (
    <main className="home">
      <h1>{player.nickname}</h1>
      <PlayerSheet player={player} />
      {progress && <Popularity {...progress.popularity} />}
      <section className="notebook" aria-label={t("home.notebook")}>
        <dl>
          <div><dt>{t("position.label")}</dt><dd>{t(`position.${player.position}`)}</dd></div>
          <div><dt>{t("tab.club")}</dt><dd><Link className="club" href="/club"><Crest design={player.club.crest} /> {clubName(t, player.club)}</Link></dd></div>
        </dl>
        <div className="next">
          {typeof known === "object" && match?.settled !== false && (
            <p className="kick-off"><span>{t("home.kickOff")}</span> <Countdown end={known.progress.nextMatch.at} ahead={known.ahead} /></p>
          )}
          {match && <Link className="button" href={`/match/${match.id}`}>{t(match.settled ? "home.match.report" : "home.match.live")}</Link>}
        </div>
      </section>
      {guest && <Invitation />}
    </main>
  );
}

function Popularity({ level, points, next }: { level: number; points: number; next: number | null }) {
  const { t } = useLocale();
  return (
    <div className="energy popularity">
      <svg viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true">
        <rect width={next === null ? 100 : (100 * points) / next} height="1" fill="#1f8f8a" />
      </svg>
      <span>{next === null ? t("home.popularity.top", { level }) : t("home.popularity", { level, points, next })}</span>
    </div>
  );
}
