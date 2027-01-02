/** What is worn, on the shelves of the shop or of the locker. */
import type { ReactNode } from "react";
import type { Player, Progress } from "../../../server/src/api.ts";
import { ITEMS } from "../../../server/src/content/items.ts";
import { ItemDrawing } from "../character/ItemDrawing.tsx";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { ItemCard } from "./ItemCard.tsx";
import { Stand, type StandProps } from "./Stand.tsx";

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
      name={(item) => t(`item.${item}` as MessageKey)}
      drawing={(item) => <ItemDrawing item={item} />}
      kind={(item) => ITEMS[item]!.rarity}
    >
      {(item) => (
        <ItemCard key={item} item={item} player={player} progress={progress} facts={facts?.(item) ?? []}>
          {(about) => children(item, about)}
        </ItemCard>
      )}
    </Stand>
  );
}
