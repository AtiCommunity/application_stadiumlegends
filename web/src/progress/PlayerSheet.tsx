/** The player at a glance: portrait, skills, and what is worn. At the top of every screen about the player. */
import type { ReactNode } from "react";
import type { Player } from "../../../server/src/api.ts";
import { ITEMS } from "../../../server/src/content/items.ts";
import { SLOTS, totalSkills, type Outfit } from "../../../server/src/game/gear.ts";
import { SKILLS, type Skills } from "../../../server/src/game/skills.ts";
import { Likeness } from "../character/Character.tsx";
import { ItemDrawing } from "../character/ItemDrawing.tsx";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { LockerIcon, PencilIcon, SLOT_ICONS } from "../icons.tsx";
import { Link, usePath } from "../navigation.tsx";
import { News, OutOfReach } from "./Status.tsx";
import { useProgress } from "./useProgress.tsx";

/** The bars of a beginner are not empty, and nobody ever fills one. */
const scaleOf = (values: number[]) => Math.max(40, ...values.map((value) => value * 1.2));

/** To the dressing room, or to the locker above the screen. */
function Way({ label, className, current = false, onPress, children }: { label: string; className?: string; current?: boolean; onPress?(): void; children: ReactNode }) {
  const same = { "aria-label": label, title: label, className, children };
  return onPress ? <button type="button" onClick={onPress} {...same} /> : <Link href="/wardrobe" aria-current={current ? "page" : undefined} {...same} />;
}

/** What the item tried on would change. */
function Arrow({ change }: { change: number }) {
  return <i className={change > 0 ? "gain" : "loss"}>{change > 0 ? `▲ +${change}` : `▼ −${-change}`}</i>;
}

interface SheetProps {
  player: Player;
  /** May be what is tried on: arrows then show what it would change. */
  outfit?: Outfit;
  /** The item being looked at: its place is ringed, and arrows show what it would change. */
  looked?: string | null;
  /** Points that the dish being looked at would add. */
  gain?: Partial<Skills>;
  /** Opens the locker above the screen, instead of leaving for the dressing room. */
  onLocker?(): void;
  /** Pressing the portrait opens the looks. */
  editable?: boolean;
}

/** With what there is to say about the last activity. */
export function PlayerSheet(props: SheetProps) {
  const { known } = useProgress();
  return (
    <>
      {known === "unreachable" && <OutOfReach />}
      {typeof known === "object" && <News reward={known.progress.reward} />}
      <Sheet {...props} />
    </>
  );
}

export function Sheet({ player, outfit = player.outfit, looked = null, gain = {}, onLocker, editable = false, slots = true }: SheetProps & { slots?: boolean }) {
  const { t } = useLocale();
  const path = usePath();
  const { known } = useProgress();
  const progress = typeof known === "object" ? known.progress : null;
  const place = looked === null ? null : ITEMS[looked]?.slot ?? null;
  const total = progress && totalSkills(progress.skills, place ? { ...outfit, [place]: looked! } : outfit);
  if (total) for (const skill of SKILLS) total[skill] += gain[skill] ?? 0;
  const worn = progress && totalSkills(progress.skills, player.outfit);
  const scale = total && scaleOf(Object.values(total));
  return (
    <section className="player-sheet" aria-label={t("sheet.label")}>
      <div className="scene likeness">
        <Likeness look={player.look} outfit={outfit} label={player.nickname} />
        {progress && <p className="talent-badge">{t("status.talent")} <b>{progress.talent}</b></p>}
        {editable && <Link className="change-looks" href="/look" aria-label={t("wardrobe.change")} title={t("wardrobe.change")}><PencilIcon /></Link>}
      </div>
      <ul className="bars" aria-busy={known === "loading"}>
        {progress && total && worn && scale && SKILLS.map((skill) => (
          <li key={skill}>
            <svg viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true">
              <rect width={(100 * total[skill]) / scale} height="1" fill="#9be23c" />
              <rect width={(100 * progress.skills[skill]) / scale} height="1" fill="#3f9a28" />
            </svg>
            <span>{t(`skill.${skill}`)}</span> {total[skill] !== worn[skill] && <Arrow change={total[skill] - worn[skill]} />}<b>{total[skill]}</b>
          </li>
        ))}
      </ul>
      {slots && (
        <ul className="slots">
          {SLOTS.map((slot) => {
            const item = outfit[slot];
            const name = `${t(`slot.${slot}`)}${t("sheet.colon")} ${item ? t(`item.${item}` as MessageKey) : t("sheet.empty")}`;
            return (
              <li key={slot} className={slot === place ? "looked" : undefined}>
                <Way onPress={onLocker} label={name} className={item ? "worn-slot" : undefined}>
                  {item ? <ItemDrawing item={item} /> : SLOT_ICONS[slot]}
                </Way>
              </li>
            );
          })}
          <li>
            <Way onPress={onLocker} label={t("look.title")} className="locker" current={path === "/wardrobe"}>
              <LockerIcon />
            </Way>
          </li>
        </ul>
      )}
    </section>
  );
}
