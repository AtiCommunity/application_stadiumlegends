import { useId, type ReactNode } from "react";
import type { Player, Progress } from "../../../server/src/api.ts";
import { itemOf, type Outfit, totalSkills } from "../../../server/src/game/gear.ts";
import { talent, talentPoints } from "../../../server/src/game/skills.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { bonusText, itemLine, itemName } from "./names.ts";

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
  const known = itemOf(item)!;
  const { slot, rarity } = known;
  const worn = player.outfit[slot] === item;
  const talentIn = (outfit: Outfit) => talent(talentPoints(totalSkills(progress.skills, outfit, player.position), player.position));
  const gain = talentIn({ ...player.outfit, [slot]: item }) - talentIn(player.outfit);
  // The same item may be in the shop and in the locker opened above it.
  const about = useId();
  return (
    <section className={`choice item ${rarity}`} aria-labelledby={about}>
      <h3 id={about}>{itemName(t, item)}</h3>
      {rarity !== "plain" && <p className="rarity">{t(`rarity.${rarity}`)}{rarity === "legendary" && ` · ${t("legendary.grows")}`}</p>}
      <p className="hint">{itemLine(t, item)}</p>
      <p className="facts">
        {bonusText(t, known, player.position).map((bonus) => <span key={bonus}>{bonus}</span>)}
        {!worn && <span className={gain < 0 ? "loss" : "gain"}>{t("fact.talent", { change: signed(gain) })}</span>}
        {facts.map((fact) => <span key={fact}>{fact}</span>)}
      </p>
      {worn && <p className="worn">{t("item.worn")}</p>}
      {children(about)}
    </section>
  );
}
