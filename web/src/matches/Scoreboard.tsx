import type { Club, Match } from "../../../server/src/api.ts";
import { Shape } from "../character/ink.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { Link } from "../navigation.tsx";
import { leagueName, leaguePath } from "../rankings/league.ts";
import { clubName } from "./club.ts";
import { Crest } from "./Crest.tsx";
import { shirts, type Colours } from "./shirts.ts";

/** The shirt of a side, with its crest. Decorative: the name of the club is written next to it. */
function Jersey({ crest, colours: [cloth, trim] }: { crest: Club["crest"]; colours: Colours }) {
  return (
    <div className="jersey">
      <svg viewBox="0 0 120 108" aria-hidden="true">
        <Shape d="M40 6Q60 20 80 6L96 12L117 42L97 56L90 46V104H30V46L23 56L3 42L24 12Z" fill={cloth} shade="M78 0H120V108H70Q84 60 78 0Z" width={5}>
          <path d="M40 6Q60 32 80 6L74 0H46ZM0 36L26 62L32 52L8 30ZM120 36L94 62L88 52L112 30ZM28 96H92V108H28Z" fill={trim} />
        </Shape>
      </svg>
      <Crest design={crest} />
    </div>
  );
}

export function Scoreboard({ match, replay }: { match: Match; replay: boolean }) {
  const { t } = useLocale();
  const { home, away, score, end, league } = match;
  const colours = shirts(match);
  return (
    <header className="scoreboard">
      <Jersey crest={home.club.crest} colours={colours.home} />
      <div>
        <h1>
          <span>{clubName(t, home.club)}</span> <span aria-hidden="true">–</span> <span>{clubName(t, away.club)}</span>
        </h1>
        <p className="stake">
          {league ? <Link href={leaguePath(league)}>{t("match.league", { name: leagueName(t, league), round: league.round })}</Link> : t("match.friendly")}
        </p>
        <p className={end || replay ? "badge" : "badge live"}>
          <span>{t(end ? "match.over" : replay ? "match.replay" : "match.live")}</span>{!end && <> <b>{match.moments.at(-1)?.minute ?? 0}'</b></>}
        </p>
        <p className="score" role="group" aria-label={t("match.score")}>{score.join(" - ")}</p>
      </div>
      <Jersey crest={away.club.crest} colours={colours.away} />
    </header>
  );
}
