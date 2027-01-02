/** A match, live then finished. */
import { useState } from "react";
import type { Match as MatchData } from "../../../server/src/api.ts";
import type { MessageKey } from "../i18n/index.ts";
import { Folders } from "../Folders.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { clubName } from "../matches/club.ts";
import { momentText } from "../matches/commentary.ts";
import { Controls } from "../matches/Controls.tsx";
import { Scoreboard } from "../matches/Scoreboard.tsx";
import { Stage } from "../matches/Stage.tsx";
import { useMatch } from "../matches/useMatch.ts";
import { useStory } from "../matches/useStory.ts";
import { Link } from "../navigation.tsx";
import { useTitle } from "../useTitle.ts";

interface Line {
  minute: number;
  text: string;
  /** The score after a goal. */
  goal: string | null;
  yours: boolean;
}

/** Everything told so far, oldest first. */
function useLines(match: MatchData): Line[] {
  const { t } = useLocale();
  const { you, score, end } = match;
  const side = you?.side ?? "home";
  const plain = (minute: number, key: string, params = {}): Line =>
    ({ minute, text: t(key as MessageKey, params), goal: null, yours: false });

  const running = { home: 0, away: 0 };
  const lines = match.moments.map((moment): Line => {
    if (moment.action === "goal") running[moment.side]++;
    return {
      minute: moment.minute,
      text: momentText(t, moment, match),
      goal: moment.action === "goal" ? `${running.home} - ${running.away}` : null,
      yours: you !== null && you.place === (moment.side === you.side ? moment.actor : moment.rival),
    };
  });
  if (match.halfTime !== null) {
    lines.splice(match.moments.filter(({ minute }) => minute <= 45).length, 0, plain(45, `match.halfTime.${match.halfTime}`));
  }
  lines.unshift(plain(0, `match.opening.${match.opening}`));
  if (end) {
    const lead = (score[0] - score[1]) * (side === "home" ? 1 : -1);
    lines.push(plain(90, `match.final.${lead > 0 ? "win" : lead < 0 ? "loss" : "draw"}.${end.line}`, { club: clubName(t, match[side].club) }));
  }
  return lines;
}

function Lineup({ match, side }: { match: MatchData; side: "home" | "away" }) {
  const { t, locale } = useLocale();
  const grades = match.end?.grades[side === "home" ? 0 : 1];
  const number = new Intl.NumberFormat(locale);
  return (
    <section>
      <h3>{clubName(t, match[side].club)}</h3>
      <ol className="lineup">
        {match[side].players.map(({ name, position }, place) => (
          <li key={place} className={match.you?.side === side && match.you.place === place ? "yours" : undefined}>
            <span className="name">{name}</span> <span className="hint">{t(`position.${position}`)}</span>
            {grades && <> <b aria-label={t("match.grade", { grade: number.format(grades[place]!) })}>{number.format(grades[place]!)}</b></>}
          </li>
        ))}
      </ol>
    </section>
  );
}

function Report({ match: latest }: { match: MatchData }) {
  const { t, locale } = useLocale();
  const [story, order] = useStory(latest);
  // While a duel is played, the rest of the screen does not know how it ends.
  const match = story.shown;
  const lines = useLines(match);
  // A screen reader hears what happens from now on, once. The rest is there to be read.
  const [already] = useState(lines.length);
  const [page, setPage] = useState<"told" | "lineups">("told");
  const last = lines.at(-1)!;
  const { you, end } = match;
  const number = new Intl.NumberFormat(locale);
  useTitle(`${clubName(t, match.home.club)} – ${clubName(t, match.away.club)}`);
  const again = <button type="button" className="button again" onClick={() => order("restart")}>{t("match.again")}</button>;
  return (
    <main className="match" data-page={page}>
      <Scoreboard match={match} replay={story.mode === "replay"} />
      {story.mode !== "over" && (
        <div className="match-scene">
          <Stage match={match} story={story} />
          <Controls story={story} over={latest.end !== null} onOrder={order} />
        </div>
      )}
      <p className="unseen" role="status" aria-label={t("match.live")}>
        {lines.length > already && story.mode !== "replay" ? `${last.minute}' ${last.text} ${match.score.join(" - ")}` : ""}
      </p>
      {you && end?.reward && (
        <section className="yourMatch" aria-labelledby="your-match">
          <h2 id="your-match">{t("match.yours")}</h2>
          <dl>
            <div><dt>{t("match.yourGrade")}</dt><dd>{number.format(end.grades[you.side === "home" ? 0 : 1][you.place]!)}</dd></div>
            <div><dt>{t("status.coins")}</dt><dd>+{end.reward.coins}</dd></div>
            <div><dt>{t("match.popularity")}</dt><dd>+{end.reward.popularity}</dd></div>
          </dl>
          <div className="then">{again}<Link className="button" href="/training">{t("home.train")}</Link></div>
        </section>
      )}
      {story.mode === "over" && !(you && end?.reward) && again}
      <Folders<"told" | "lineups">
        label={t("match.report")}
        current={page}
        onOpen={setPage}
        folders={[["told", t("match.commentary")], ["lineups", t("match.lineups")]]}
      />
      <div className="report-pages">
        <ol className="commentary" tabIndex={0} reversed aria-label={t("match.commentary")}>
          {lines.map((line, index) => (
            <li key={index} className={[line.goal && "goal", line.yours && "yours"].filter(Boolean).join(" ")}>
              <span className="minute">{line.minute}'</span> <span>{line.goal && <b className="running">{line.goal} </b>}{line.text}</span>
            </li>
          )).reverse()}
        </ol>
        <section className="lineups" aria-label={t("match.lineups")}>
          <Lineup match={match} side="home" />
          <Lineup match={match} side="away" />
        </section>
      </div>
    </main>
  );
}

function Missing() {
  const { t } = useLocale();
  useTitle(t("match.missing"));
  return (
    <main className="page">
      <h1>{t("match.missing")}</h1>
      <Link className="button" href="/">{t("notFound.home")}</Link>
    </main>
  );
}

export function Match({ id }: { id: string }) {
  const { t } = useLocale();
  const { match, refresh } = useMatch(id);
  if (match === "loading") return <main aria-busy="true" />;
  if (match === "missing") return <Missing />;
  if (match === "unreachable") {
    return (
      <main className="page">
        <p>{t("error.unreachable")}</p>
        <button type="button" className="button" onClick={() => void refresh()}>{t("error.retry")}</button>
      </main>
    );
  }
  return <Report match={match} />;
}
