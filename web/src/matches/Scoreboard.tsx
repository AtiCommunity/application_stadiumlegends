import type { Match } from "../../../server/src/api.ts";
import { CLUBS } from "../../../server/src/content/clubs.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { clubName } from "./club.ts";
import { Crest } from "./Crest.tsx";

export function Scoreboard({ match: { home, away, score, end } }: { match: Match }) {
  const { t } = useLocale();
  return (
    <header className="scoreboard">
      <Crest design={CLUBS[home.club]} />
      <div>
        <p className={end ? "badge" : "badge live"}>{t(end ? "match.over" : "match.live")}</p>
        <p className="score" role="group" aria-label={t("match.score")}>{score.join(" - ")}</p>
      </div>
      <Crest design={CLUBS[away.club]} />
      <h1>
        <span>{t(clubName(home.club))}</span> <span aria-hidden="true">–</span> <span>{t(clubName(away.club))}</span>
      </h1>
    </header>
  );
}
