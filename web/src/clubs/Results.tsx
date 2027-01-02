import type { ReactNode } from "react";
import type { Club } from "../../../server/src/api.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Crest } from "../matches/Crest.tsx";
import { clubName } from "../matches/club.ts";
import { Link } from "../navigation.tsx";
import { useWhen } from "../useWhen.ts";

const outcome = ([own, other]: [number, number]) => (own > other ? "won" : own < other ? "lost" : "drawn");

type Result = NonNullable<Club["season"]>["results"][number];

/** Matches that are over, each of them leading to its report. `children`: what to add about one. */
export function MatchList<T extends Result>({ results, children }: { results: T[]; children?(result: T): ReactNode }) {
  const { t } = useLocale();
  const time = useWhen();
  return (
    <ul>
      {results.map((result) => {
        const { match, at, home, opponent, score } = result;
        return (
          <li key={match}>
            <Link href={`/match/${match}`}>
              <b className={`outcome ${outcome(score)}`}>{t(`club.result.${outcome(score)}`)}</b>
              <span className="opponent"><Crest design={opponent.crest} /> <span>{clubName(t, opponent)}</span></span>
              <small>{children ? children(result) : t(home ? "club.result.home" : "club.result.away")}</small>
              <strong>{score.join(" - ")}</strong>
              <time dateTime={at}>{time(at)}</time>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** For visitors, in place of the chat: the season of the club in numbers, and its last matches. */
export function Results({ season }: { season: NonNullable<Club["season"]> }) {
  const { t, locale } = useLocale();
  const { played, won, drawn, lost, scored, conceded, points, results } = season;
  const difference = new Intl.NumberFormat(locale, { signDisplay: "exceptZero" }).format(scored - conceded);
  return (
    <section className="results" aria-labelledby="results">
      <div className="title">
        <h2 id="results">{t("club.results")}</h2>
        <dl className="tally">
          {([["league.points", points], ["league.played", played], ["league.won", won], ["league.drawn", drawn], ["league.lost", lost], ["league.difference", difference]] as const).map(([key, value]) => (
            <div key={key}><dt title={t(key)}><span aria-hidden="true">{t(`${key}.short`)}</span><span className="unseen">{t(key)}</span></dt><dd>{value}</dd></div>
          ))}
        </dl>
      </div>
      {results.length === 0 ? <p className="hint">{t("club.results.none")}</p> : <MatchList results={results} />}
    </section>
  );
}
