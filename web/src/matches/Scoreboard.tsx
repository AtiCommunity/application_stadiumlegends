import type { Match } from "../../../server/src/api.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Link } from "../navigation.tsx";
import { leagueName, leaguePath } from "../rankings/league.ts";
import { clubName } from "./club.ts";
import { Crest } from "./Crest.tsx";

export function Scoreboard({ match: { home, away, score, end, league } }: { match: Match }) {
  const { t } = useLocale();
  return (
    <header className="scoreboard">
      <Crest design={home.club.crest} />
      <div>
        <p className={end ? "badge" : "badge live"}>{t(end ? "match.over" : "match.live")}</p>
        <p className="score" role="group" aria-label={t("match.score")}>{score.join(" - ")}</p>
      </div>
      <Crest design={away.club.crest} />
      <p className="stake">
        {league ? <Link href={leaguePath(league)}>{t("match.league", { name: leagueName(t, league), round: league.round })}</Link> : t("match.friendly")}
      </p>
      <h1>
        <span>{clubName(t, home.club)}</span> <span aria-hidden="true">–</span> <span>{clubName(t, away.club)}</span>
      </h1>
    </header>
  );
}
