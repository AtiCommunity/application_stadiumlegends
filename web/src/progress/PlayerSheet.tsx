/** The player at a glance: portrait, skills, and what is worn. At the top of every screen about the player. */
import type { Player } from "../../../server/src/api.ts";
import { SLOTS, totalSkills, type Outfit } from "../../../server/src/game/gear.ts";
import { SKILLS } from "../../../server/src/game/skills.ts";
import { Character } from "../character/Character.tsx";
import { ItemDrawing } from "../character/ItemDrawing.tsx";
import { Scene } from "../character/Scene.tsx";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { LockerIcon, SLOT_ICONS } from "../icons.tsx";
import { Link, usePath } from "../navigation.tsx";
import { News, OutOfReach } from "./Status.tsx";
import { useProgress } from "./useProgress.tsx";

/** The bars of a beginner are not empty, and nobody ever fills one. */
const scaleOf = (values: number[]) => Math.max(40, ...values.map((value) => value * 1.2));

/** `outfit` may be what is tried on: the bars then show what it would change. */
export function PlayerSheet({ player, outfit = player.outfit }: { player: Player; outfit?: Outfit }) {
  const { t } = useLocale();
  const path = usePath();
  const { known } = useProgress();
  const progress = typeof known === "object" ? known.progress : null;
  const total = progress && totalSkills(progress.skills, outfit);
  const scale = total && scaleOf(Object.values(total));
  return (
    <>
      {known === "unreachable" && <OutOfReach />}
      {progress && <News reward={progress.reward} />}
      <section className="player-sheet" aria-label={t("sheet.label")}>
        <Scene>
          <Character look={player.look} outfit={outfit} label={player.nickname} />
          {progress && <p className="talent-badge">{t("status.talent")} <b>{progress.talent}</b></p>}
        </Scene>
        <ul className="bars" aria-busy={known === "loading"}>
          {progress && total && scale && SKILLS.map((skill) => (
            <li key={skill}>
              <svg viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true">
                <rect width={(100 * total[skill]) / scale} height="1" fill="#ffcf33" />
                <rect width={(100 * progress.skills[skill]) / scale} height="1" fill="#3f9a28" />
              </svg>
              <span>{t(`skill.${skill}`)}</span> <b>{total[skill]}</b>
            </li>
          ))}
        </ul>
        <ul className="slots">
          {SLOTS.map((slot) => {
            const item = outfit[slot];
            const name = `${t(`slot.${slot}`)}${t("sheet.colon")} ${item ? t(`item.${item}` as MessageKey) : t("sheet.empty")}`;
            return (
              <li key={slot}>
                <Link href="/wardrobe" aria-label={name} title={name} className={item ? "worn-slot" : undefined}>
                  {item ? <ItemDrawing item={item} /> : SLOT_ICONS[slot]}
                </Link>
              </li>
            );
          })}
          <li>
            <Link className="locker" href="/wardrobe" aria-label={t("look.title")} title={t("look.title")} aria-current={path === "/wardrobe" ? "page" : undefined}>
              <LockerIcon />
            </Link>
          </li>
        </ul>
      </section>
    </>
  );
}
