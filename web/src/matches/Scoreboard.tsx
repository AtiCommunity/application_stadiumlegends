import type { Match } from "../../../server/src/api.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { clubName } from "./club.ts";
import { Crest } from "./Crest.tsx";

export function Scoreboard({ match: { home, away, score, end } }: { match: Match }) {
  const { t } = useLocale();
  return (
    <header className="scoreboard">
      <Crest design={home.club.crest} />
      <div>
        <p className={end ? "badge" : "badge live"}>{t(end ? "match.over" : "match.live")}</p>
        <p className="score" role="group" aria-label={t("match.score")}>{score.join(" - ")}</p>
      </div>
      <Crest design={away.club.crest} />
      <h1>
        <span>{clubName(t, home.club)}</span> <span aria-hidden="true">–</span> <span>{clubName(t, away.club)}</span>
      </h1>
    </header>
  );
}
