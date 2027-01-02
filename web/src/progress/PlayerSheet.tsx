/** The player at a glance: portrait, skills, and what is worn. At the top of every screen about the player. */
import type { ReactNode } from "react";
import type { Player } from "../../../server/src/api.ts";
import { ITEMS } from "../../../server/src/content/items.ts";
import { itemBonus, SLOTS, totalSkills, type Outfit } from "../../../server/src/game/gear.ts";
import { SKILLS_OF, type Skills } from "../../../server/src/game/skills.ts";
import type { Position } from "../../../server/src/look.ts";
import { Likeness } from "../character/Character.tsx";
import { Help } from "../Help.tsx";
import { ItemDrawing } from "../character/ItemDrawing.tsx";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { LockerIcon, PencilIcon, SLOT_ICONS } from "../icons.tsx";
import { shirtOf } from "../matches/shirts.ts";
import { SkillBar } from "./SkillBar.tsx";
import { News, OutOfReach } from "./Status.tsx";
import { useProgress } from "./useProgress.tsx";

/** What the item tried on would change. */
function Arrow({ change }: { change: number }) {
  return <i className={change > 0 ? "gain" : "loss"}>{change > 0 ? `▲ +${change}` : `▼ −${-change}`}</i>;
}

/** What another player wears, and what it gives. `children`: the sign of an empty place. */
function Worn({ name, item, position, children }: { name: string; item: string | undefined; position: Position; children: ReactNode }) {
  const { t } = useLocale();
  if (!item) return <span className="empty-slot" role="img" aria-label={name}>{children}</span>;
  const bonus = itemBonus(ITEMS[item]!, position);
  return (
    <Help
      name={name}
      className="worn-slot"
      text={<><p><b>{t(`item.${item}` as MessageKey)}</b></p><p>{SKILLS_OF[position].filter((skill) => bonus[skill]).map((skill) => `+${bonus[skill]} ${t(`skill.${skill}`)}`).join(", ")}</p></>}
    >
      <ItemDrawing item={item} />
    </Help>
  );
}

interface SheetProps {
  player: Player;
  /** May be what is tried on: arrows then show what it would change. */
  outfit?: Outfit;
  /** The item being looked at: its place is ringed, and arrows show what it would change. */
  looked?: string | null;
  /** Points that the dish being looked at would add. */
  gain?: Partial<Skills>;
  /** Another player, whose gear explains itself when pressed. Without it, the reader. */
  seen?: { skills: Skills; talent: number };
  /** Opens the locker above the screen. */
  onLocker?(): void;
  /** Pressing the portrait opens the looks. */
  onLooks?(): void;
}

/** With what there is to say about the last activity. */
export function PlayerSheet(props: SheetProps) {
  const { known } = useProgress();
  return (
    <>
      {known === "unreachable" && <OutOfReach />}
      <News />
      <Sheet {...props} />
    </>
  );
}

export function Sheet({ player, outfit = player.outfit, looked = null, gain = {}, onLocker, onLooks, seen, slots = true }: SheetProps & { slots?: boolean }) {
  const { t } = useLocale();
  const { known } = useProgress();
  const progress = seen ?? (typeof known === "object" ? known.progress : null);
  const place = looked === null ? null : ITEMS[looked]?.slot ?? null;
  const total = progress && totalSkills(progress.skills, place ? { ...outfit, [place]: looked! } : outfit, player.position);
  const skills = SKILLS_OF[player.position];
  if (total) for (const skill of skills) total[skill] += gain[skill] ?? 0;
  const worn = progress && totalSkills(progress.skills, player.outfit, player.position);
  return (
    <section className="player-sheet" aria-label={t("sheet.label")}>
      <div className="scene likeness">
        <Likeness look={player.look} shirt={shirtOf(player.club)} label={player.nickname} />
        {progress && <p className="talent-badge">{t("status.talent")} <b>{progress.talent}</b></p>}
        {onLooks && <button type="button" className="change-looks" aria-label={t("wardrobe.change")} title={t("wardrobe.change")} onClick={onLooks}><PencilIcon /></button>}
      </div>
      <Help
        name={t("help.skills.name")}
        className="skills"
        text={(
          <>
            <p>{t("help.skills")}</p>
            {progress && worn && (
              <dl>
                {skills.map((skill) => {
                  const gear = worn[skill] - progress.skills[skill];
                  return <div key={skill}><dt>{t(`skill.${skill}`)}</dt><dd>{gear > 0 ? t("help.skills.gear", { own: progress.skills[skill], gear }) : progress.skills[skill]}</dd></div>;
                })}
              </dl>
            )}
          </>
        )}
      >
        <ul className="bars" aria-busy={!seen && known === "loading"}>
          {progress && total && worn && skills.map((skill) => (
            <li key={skill}>
              <SkillBar own={progress.skills[skill]} total={total[skill]} />
              <span>{t(`skill.${skill}`)}</span> {total[skill] !== worn[skill] && <Arrow change={total[skill] - worn[skill]} />}<b>{total[skill]}</b>
            </li>
          ))}
        </ul>
      </Help>
      {slots && (
        <ul className="slots">
          {SLOTS.map((slot) => {
            const item = outfit[slot];
            const name = `${t(`slot.${slot}`)}${t("sheet.colon")} ${item ? t(`item.${item}` as MessageKey) : t("sheet.empty")}`;
            return (
              <li key={slot} className={slot === place ? "looked" : undefined}>
                {seen ? <Worn name={name} item={item} position={player.position}>{SLOT_ICONS[slot]}</Worn> : <button type="button" aria-label={name} title={name} className={item ? "worn-slot" : undefined} onClick={onLocker}>
                  {item ? <ItemDrawing item={item} /> : SLOT_ICONS[slot]}
                </button>}
              </li>
            );
          })}
          {!seen && (
            <li>
              <button type="button" aria-label={t("look.title")} title={t("look.title")} className="locker" onClick={onLocker}>
                <LockerIcon />
              </button>
            </li>
          )}
        </ul>
      )}
    </section>
  );
}
