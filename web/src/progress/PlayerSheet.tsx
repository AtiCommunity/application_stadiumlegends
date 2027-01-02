/** The player at a glance: portrait, skills, and what is worn. At the top of every screen about the player. */
import type { ReactNode } from "react";
import type { Player } from "../../../server/src/api.ts";
import { itemOf, type Outfit, SLOTS, totalSkills } from "../../../server/src/game/gear.ts";
import { SKILLS_OF, type Skills, WEIGHTS } from "../../../server/src/game/skills.ts";
import type { Position } from "../../../server/src/look.ts";
import { ChangingRoom } from "../activities/rooms.tsx";
import { Character, Likeness } from "../character/Character.tsx";
import { Help } from "../Help.tsx";
import { ItemDrawing } from "../character/ItemDrawing.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { LockerIcon, PencilIcon, SLOT_ICONS } from "../icons.tsx";
import { shirtOn } from "../matches/shirts.ts";
import { SkillBar } from "./SkillBar.tsx";
import { News, OutOfReach } from "./Status.tsx";
import { tierOf } from "../tiers.ts";
import { usePhone } from "../usePhone.ts";
import { useProgress } from "./useProgress.tsx";
import { bonusText, itemName } from "./names.ts";

/** What the item tried on would change. */
function Arrow({ change }: { change: number }) {
  return <i className={change > 0 ? "gain" : "loss"}>{change > 0 ? `▲ +${change}` : `▼ −${-change}`}</i>;
}

/** What another player wears, and what it gives. `children`: the sign of an empty place. */
function Worn({ name, item, position, children }: { name: string; item: string | undefined; position: Position; children: ReactNode }) {
  const { t } = useLocale();
  const known = item ? itemOf(item) : null;
  if (!item || !known) return <span className="empty-slot" role="img" aria-label={name}>{children}</span>;
  return (
    <Help
      name={name}
      className="worn-slot"
      text={<><p><b>{itemName(t, item)}</b></p><p>{bonusText(t, known, position).join(", ")}</p></>}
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
  seen?: { skills: Skills; talent: number; level: number };
  /** Opens the locker above the screen. */
  onLocker?(): void;
  /** Pressing the portrait opens the looks. */
  onLooks?(): void;
}

/** What there is to say about the last activity. */
export function Told() {
  const { known } = useProgress();
  return (
    <>
      {known === "unreachable" && <OutOfReach />}
      <News />
    </>
  );
}

export function PlayerSheet(props: SheetProps) {
  return (
    <>
      <Told />
      <Sheet {...props} />
    </>
  );
}

export function Sheet({ player, outfit = player.outfit, looked = null, gain = {}, onLocker, onLooks, seen, slots = true }: SheetProps & { slots?: boolean }) {
  const { t } = useLocale();
  const { known } = useProgress();
  const own = typeof known === "object" ? known.progress : null;
  const progress = seen ?? own;
  /** On a phone the sheet opens the screen: the player stands in a room, which follows how well known they are. */
  const standing = usePhone() && slots;
  const place = looked === null ? null : itemOf(looked)?.slot ?? null;
  const total = progress && totalSkills(progress.skills, place ? { ...outfit, [place]: looked! } : outfit, player.position);
  const skills = SKILLS_OF[player.position];
  if (total) for (const skill of skills) total[skill] += gain[skill] ?? 0;
  const worn = progress && totalSkills(progress.skills, player.outfit, player.position);
  const talent = progress && <p className="talent-badge">{t("status.talent")} <b>{progress.talent}</b></p>;
  return (
    <section className="player-sheet" aria-label={t("sheet.label")}>
      <div className={standing ? "scene stage-front" : `scene likeness as-${player.position}`}>
        {standing
          ? <><ChangingRoom tier={tierOf(seen?.level ?? own?.popularity.level ?? 1)} /><Character look={player.look} shirt={shirtOn(player)} label={player.nickname} /></>
          : <Likeness look={player.look} shirt={shirtOn(player)} label={player.nickname} />}
        {!standing && talent}
        {onLooks && <button type="button" className="change-looks" aria-label={t("wardrobe.change")} title={t("wardrobe.change")} onClick={onLooks}><PencilIcon /></button>}
      </div>
      {standing && <div className="name-plate"><b aria-hidden="true">{player.nickname}</b>{talent}</div>}
      <ul className="bars" aria-busy={!seen && known === "loading"}>
        {progress && total && worn && skills.map((skill) => {
          const own = progress.skills[skill];
          const gear = worn[skill] - own;
          return (
            <Help
              key={skill}
              as="li"
              name={t("help.skill.name", { skill: t(`skill.${skill}`) })}
              text={(
                <>
                  <p><b>{t(`skill.${skill}`)}</b>{gear > 0 && <>{t("sheet.colon")} {t("help.skill.gear", { own, gear })}</>}</p>
                  <p>{t(`skill.${skill}.use`)}</p>
                  <p>{t("help.skill.weight", { percent: WEIGHTS[player.position][skill]! })} {t("help.talent")}</p>
                </>
              )}
            >
              <SkillBar own={own} total={total[skill]} />
              <span>{t(`skill.${skill}`)}</span> {total[skill] !== worn[skill] && <Arrow change={total[skill] - worn[skill]} />}<b>{total[skill]}</b>
            </Help>
          );
        })}
      </ul>
      {slots && (
        <ul className="slots">
          {SLOTS.map((slot) => {
            const item = outfit[slot];
            const name = `${t(`slot.${slot}`)}${t("sheet.colon")} ${item ? itemName(t, item) : t("sheet.empty")}`;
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
