/** Once a match is over: who scored, who did what, who was the best, and what it brought to the player. */
import type { Match } from "../../../server/src/api.ts";
import { createRandom } from "../../../server/src/game/random.ts";
import { randomLook } from "../../../server/src/look.ts";
import { Bust } from "../character/Character.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { Link } from "../navigation.tsx";
import { clubName } from "./club.ts";
import type { Side } from "./passages.ts";
import { FIGURES, recapOf } from "./recap.ts";
import { shirts } from "./shirts.ts";

export function Recap({ match, end, onAgain }: { match: Match; end: NonNullable<Match["end"]>; onAgain(): void }) {
  const { t, locale } = useLocale();
  const { you } = match;
  const { scorers, figures, best, duels } = recapOf(match, end);
  const colours = shirts(match);
  const number = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { style: "percent" });
  const star = match[best.side].players[best.place]!;
  const scored = (side: Side) => (
    <ul aria-label={clubName(t, match[side].club)}>
      {scorers[side].map(({ place, minutes }) => (
        <li key={place} className={you?.side === side && you.place === place ? "me" : undefined}>
          {match[side].players[place]!.name} <span className="minute">{minutes.map((minute) => `${minute}'`).join(", ")}</span>
        </li>
      ))}
    </ul>
  );
  const own = you && end.duels?.[you.side === "home" ? 0 : 1][you.place];
  const fights = duels && [
    { title: t("match.duels.strongest"), ...duels.strongest },
    { title: t("match.duels.weakest"), ...duels.weakest },
    ...(you && own ? [{ title: t("match.duels.yours"), side: you.side, place: you.place, won: own[0], lost: own[1] }] : []),
  ];
  return (
    <section className="recap" aria-label={t("match.recap")}>
      {you && end.reward && (
        <section className="yourMatch" aria-labelledby="your-match">
          <h2 id="your-match">{t("match.yours")}</h2>
          <dl>
            <div><dt>{t("match.yourGrade")}</dt><dd>{number.format(end.grades[you.side === "home" ? 0 : 1][you.place]!)}</dd></div>
            <div><dt>{t("status.coins")}</dt><dd>+{end.reward.coins}</dd></div>
            <div><dt>{t("match.popularity")}</dt><dd>+{end.reward.popularity}</dd></div>
          </dl>
        </section>
      )}
      <section className="recap-best" aria-labelledby="best">
        <Bust look={star.drawn?.look ?? randomLook(createRandom(star.name))} shirt={{ ...colours[best.side], number: star.number }} />
        <div>
          <h2 id="best">{t("match.best")}</h2>
          <p><b>{star.name}</b> <span className="hint">{clubName(t, match[best.side].club)}</span></p>
        </div>
        <b className="recap-grade" aria-label={t("match.grade", { grade: number.format(best.grade) })}>{number.format(best.grade)}</b>
      </section>
      <section className="recap-goals" aria-labelledby="scorers">
        <h2 id="scorers">{t("match.scorers")}</h2>
        {match.score[0] + match.score[1] === 0 ? <p>{t("match.noGoal")}</p> : <div>{scored("home")}{scored("away")}</div>}
      </section>
      <table className="recap-figures">
        <thead className="unseen">
          <tr><th scope="col">{clubName(t, match.home.club)}</th><td /><th scope="col">{clubName(t, match.away.club)}</th></tr>
        </thead>
        <tbody>
          {FIGURES.map((figure) => {
            const values = figures[figure];
            if (!values) return null;
            const [home, away] = values;
            const show = (value: number) => (figure === "possession" || figure === "conversion" ? percent.format(value / 100) : number.format(value));
            return (
              <tr key={figure}>
                <td>{show(home)}</td>
                <th scope="row">
                  {t(`match.figure.${figure}`)}
                  <span className="recap-bar" aria-hidden="true">
                    <i style={{ flexGrow: home, background: colours.home.cloth[0] }} /><i style={{ flexGrow: away, background: colours.away.cloth[0] }} />
                  </span>
                </th>
                <td>{show(away)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {fights && (
        <section className="recap-duels" aria-labelledby="duels">
          <h2 id="duels">{t("match.duels")}</h2>
          <dl>
            {fights.map(({ title, side, place, won, lost }) => (
              <div key={title} className={you?.side === side && you.place === place ? "me" : undefined}>
                <dt>{title}</dt>
                <dd>{match[side].players[place]!.name}</dd>
                <dd aria-label={t("match.duels.count", { won, lost })}>{won} - {lost}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      <div className="recap-next">
        <button type="button" className="button" onClick={onAgain}>{t("match.again")}</button>
        {you && end.reward && <Link className="button" href="/training">{t("home.train")}</Link>}
      </div>
    </section>
  );
}
