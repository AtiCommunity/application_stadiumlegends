import type { Player } from "../../../server/src/api.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { WEIGHTS } from "../../../server/src/game/skills.ts";
import { Character } from "../character/Character.tsx";
import { Pitch } from "../character/Scene.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { BallIcon } from "../icons.tsx";
import { Place } from "../progress/Place.tsx";
import { useProgress } from "../progress/useProgress.tsx";

export function Training({ player }: { player: Player }) {
  const { t } = useLocale();
  const { startTraining } = useProgress();
  const { energy, minutes } = SETTINGS.training;
  const drawn = <Character look={player.look} outfit={player.outfit} label={player.nickname} />;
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
        ? t("combo.next", { count: combo.count + 1, percent: combo.nextPercent })
        : t("combo.start"))}
      choices={(progress) => progress.trainings.map(({ skill, price }) => {
        const missing = price - progress.coins;
        const points = progress.skills[skill];
        return {
          id: skill,
          name: t(`skill.${skill}`),
          note: String(points),
          text: `${t(`skill.${skill}.line`)} ${t("training.weight", { points, percent: WEIGHTS[player.position][skill] })}`,
          facts: [
            [t("sheet.minutes"), t("sheet.time", { minutes })],
            [t("sheet.energy"), `−${energy}`],
            [t("sheet.price"), t("sheet.coins", { coins: price })],
          ],
          obstacle: progress.energy < energy ? t("obstacle.energy") : missing > 0 ? t("obstacle.coins", { coins: missing }) : null,
          onStart: () => void startTraining(skill),
        };
      })}
    />
  );
}
