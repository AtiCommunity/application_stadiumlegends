import { useId, type ReactNode } from "react";
import type { Player, Progress } from "../../../server/src/api.ts";
import { ITEMS } from "../../../server/src/content/items.ts";
import { itemBonus, totalSkills, type Outfit } from "../../../server/src/game/gear.ts";
import { SKILLS_OF, talent, talentPoints } from "../../../server/src/game/skills.ts";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";

const signed = (value: number) => (value < 0 ? `−${-value}` : `+${value}`);

interface ItemCardProps {
  item: string;
  player: Player;
  progress: Progress;
  /** Shown after the bonuses. */
  facts?: string[];
  /** The buttons. `about` names the item for them. */
  children(about: string): ReactNode;
}

/** An item, with what it would change compared with what is worn in the same place. */
export function ItemCard({ item, player, progress, facts = [], children }: ItemCardProps) {
  const { t } = useLocale();
  const { slot, rarity } = ITEMS[item]!;
  const bonus = itemBonus(ITEMS[item]!, player.position);
  const worn = player.outfit[slot] === item;
  const talentIn = (outfit: Outfit) => talent(talentPoints(totalSkills(progress.skills, outfit, player.position), player.position));
  const gain = talentIn({ ...player.outfit, [slot]: item }) - talentIn(player.outfit);
  // The same item may be in the shop and in the locker opened above it.
  const about = useId();
  return (
    <section className={`choice item ${rarity}`} aria-labelledby={about}>
      <h3 id={about}>{t(`item.${item}` as MessageKey)}</h3>
      {rarity !== "plain" && <p className="rarity">{t(`rarity.${rarity}`)}</p>}
      <p className="hint">{t(`item.${item}.line` as MessageKey)}</p>
      <p className="facts">
        {SKILLS_OF[player.position].map((skill) => bonus[skill] && <span key={skill}>{`+${bonus[skill]} ${t(`skill.${skill}`)}`}</span>)}
        {!worn && <span className={gain < 0 ? "loss" : "gain"}>{t("fact.talent", { change: signed(gain) })}</span>}
        {facts.map((fact) => <span key={fact}>{fact}</span>)}
      </p>
      {worn && <p className="worn">{t("item.worn")}</p>}
      {children(about)}
    </section>
  );
}
