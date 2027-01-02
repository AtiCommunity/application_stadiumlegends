import type { Player } from "../../../server/src/api.ts";
import { WEIGHTS } from "../../../server/src/game/skills.ts";
import { Character } from "../character/Character.tsx";
import { Pitch } from "../character/Scene.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { BallIcon } from "../icons.tsx";
import { shirtOf } from "../matches/shirts.ts";
import { Place } from "../progress/Place.tsx";
import { useProgress } from "../progress/useProgress.tsx";

export function Training({ player }: { player: Player }) {
  const { t, locale } = useLocale();
  const { startTraining } = useProgress();
  const number = (value: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value);
  const drawn = <Character look={player.look} shirt={shirtOf(player.club)} label={player.nickname} />;
  return (
    <Place
      title={t("training.title")}
      heading={t("training.sessions")}
      action={t("training.train")}
      kind="training"
      backdrop={<Pitch />}
      host={drawn}
      busy={<>{drawn}<div className="prop"><BallIcon /></div></>}
      remark={({ combo }) => (combo.nextPercent > 0
        ? t("combo.next", { count: combo.count, percent: combo.nextPercent })
        : t("combo.start"))}
      choices={(progress) => progress.trainings.map(({ skill, minutes, energy, coins, level, points }) => ({
        id: skill,
        name: t(`skill.${skill}`),
        note: number(level),
        text: `${t(`skill.${skill}.line`)} ${t("training.weight", { points: number(level), percent: WEIGHTS[player.position][skill] })}`,
        facts: [
          [t("sheet.minutes"), t("sheet.time", { minutes: number(minutes * (1 - progress.speed)) })],
          [t("sheet.energy"), `−${number(energy)}`],
          [t("sheet.pay"), t("sheet.coins", { coins })],
          [t("sheet.gain"), t("sheet.points", { points: number(points) })],
        ],
        obstacle: progress.energy < energy ? t("obstacle.energy") : null,
        onStart: () => void startTraining(skill),
      }))}
    />
  );
}
