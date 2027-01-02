import type { Match } from "../../../server/src/api.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Link } from "../navigation.tsx";
import { leagueName, leaguePath } from "../rankings/league.ts";
import { clubName } from "./club.ts";
import { Jersey } from "./Jersey.tsx";
import { shirts } from "./shirts.ts";

export function Scoreboard({ match, replay }: { match: Match; replay: boolean }) {
  const { t } = useLocale();
  const { home, away, score, end, league } = match;
  const colours = shirts(match);
  return (
    <header className="scoreboard">
      <Jersey crest={home.club.crest} kit={colours.home} />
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
      <Jersey crest={away.club.crest} kit={colours.away} />
    </header>
  );
}
