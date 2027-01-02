import { useState } from "react";
import type { Player } from "../../../server/src/api.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { WEIGHTS } from "../../../server/src/game/skills.ts";
import { drillOf } from "../activities/drills.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { Place } from "../progress/Place.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { tierOf, type Tier } from "../tiers.ts";

const { star } = SETTINGS.training;

/** Where the chosen training takes place. The next one appears over the one before. */
function Preview({ skill, tier }: { skill: string; tier: Tier }) {
  const [shown, setShown] = useState([skill]);
  if (shown.at(-1) !== skill) setShown([shown.at(-1)!, skill]);
  return shown.map((each) => {
    const { Place: Spot } = drillOf(each);
    return <div key={each} className="training-ground"><Spot tier={tier} /></div>;
  });
}

export function Training({ player }: { player: Player }) {
  const { t, locale } = useLocale();
  const { known, startTraining } = useProgress();
  const activity = typeof known === "object" ? known.progress.activity : null;
  const drill = activity?.kind === "training" ? drillOf(activity.skill) : null;
  const tier = tierOf(typeof known === "object" ? known.progress.popularity.level : 1);
  const number = (value: number, digits = 0) => new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(value);
  return (
    <Place
      title={t("training.title")}
      heading={t("training.sessions")}
      action={t("training.train")}
      kind="training"
      backdrop={(chosen) => (drill ? <drill.Place tier={tier} /> : chosen && <Preview skill={chosen} tier={tier} />)}
      host={(chosen) => {
        const { Scene } = drillOf(chosen ?? "");
        return <Scene key={chosen} player={player} tier={tier} />;
      }}
      busy={drill && <drill.Scene player={player} tier={tier} />}
      remarks={({ combo, trainingsToday }) => [
        combo.nextPercent > 0 ? t("combo.next", { count: combo.count, percent: combo.nextPercent }) : t("combo.start"),
        ...trainingsToday < star.trainings ? [t("training.star", { done: trainingsToday, all: star.trainings })] : [],
      ]}
      choices={(progress) => progress.trainings.map(({ skill, minutes, energy, coins, level, points, stars }) => ({
        id: skill,
        name: t(`skill.${skill}`),
        star: stars > 0,
        note: number(level),
        text: `${t(`skill.${skill}.line`)} ${t("training.weight", { points: number(level), percent: WEIGHTS[player.position][skill] ?? 0 })}`,
        facts: [
          [t("sheet.minutes"), t("sheet.time", { minutes: number(minutes * (1 - progress.speed), 1) })],
          [t("sheet.energy"), `−${number(energy)}`],
          [t("sheet.pay"), stars > 0 ? t("sheet.coins.star", { coins }) : t("sheet.coins", { coins })],
          [t("sheet.gain"), t("sheet.points", { points: number(points) })],
        ],
        obstacle: progress.energy < energy ? t("obstacle.energy") : null,
        onStart: () => void startTraining(skill),
      }))}
    />
  );
}
