/** What is worn, on the shelves of the shop or of the locker. */
import type { ReactNode } from "react";
import type { Player, Progress } from "../../../server/src/api.ts";
import { itemBonus, itemOf } from "../../../server/src/game/gear.ts";
import { SKILLS_OF } from "../../../server/src/game/skills.ts";
import { ItemDrawing } from "../character/ItemDrawing.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { ItemCard } from "./ItemCard.tsx";
import { Stand, type StandProps } from "./Stand.tsx";
import { itemName } from "./names.ts";

interface ShelvesProps extends Omit<StandProps, "name" | "drawing" | "kind" | "children"> {
  player: Player;
  progress: Progress;
  /** Shown after the bonuses, on the sheet. */
  facts?(item: string): string[];
  /** The buttons of the sheet. */
  children(item: string, about: string): ReactNode;
}

export function Shelves({ player, progress, facts, children, ...stand }: ShelvesProps) {
  const { t } = useLocale();
  return (
    <Stand
      {...stand}
      name={(item) => itemName(t, item)}
      drawing={(item) => <ItemDrawing item={item} />}
      effect={(item) => {
        const bonus = itemBonus(itemOf(item)!, player.position);
        return SKILLS_OF[player.position].filter((skill) => bonus[skill]).map((skill) => `+${bonus[skill]} ${t(`skill.${skill}`)}`).join(", ");
      }}
      kind={(item) => itemOf(item)!.rarity}
    >
      {(item) => (
        <ItemCard key={item} item={item} player={player} progress={progress} facts={facts?.(item) ?? []}>
          {(about) => children(item, about)}
        </ItemCard>
      )}
    </Stand>
  );
}
