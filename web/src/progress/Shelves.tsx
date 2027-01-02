/** Items side by side, as on the shelves of a shop: pressing one opens its sheet below. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ITEMS } from "../../../server/src/content/items.ts";
import type { Player, Progress } from "../../../server/src/api.ts";
import { ItemDrawing } from "../character/ItemDrawing.tsx";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { ItemCard } from "./ItemCard.tsx";

interface ShelvesProps {
  items: string[];
  label: string;
  player: Player;
  progress: Progress;
  /** Written under the drawing, in very few letters. */
  tag(item: string): string | null;
  /** Shown after the bonuses, on the sheet. */
  facts?(item: string): string[];
  /** Who stands between the shelves. */
  seller?: ReactNode;
  /** On the counter, in front of the seller, with its own sheet. */
  special?: { item: string; tag: string | null; sheet: ReactNode } | null;
  /** Under what is on the counter. */
  counter?: ReactNode;
  /** Told which item was pressed. */
  onLook?(item: string): void;
  /** The buttons of the sheet. */
  children(item: string, about: string): ReactNode;
}

export function Shelves({ items, label, player, progress, tag, facts, seller, special, counter, onLook, children }: ShelvesProps) {
  const { t } = useLocale();
  const [wanted, setWanted] = useState<string | null>(null);
  const onCounter = special != null && (wanted === special.item || items.length === 0);
  const chosen = onCounter ? special.item : wanted !== null && items.includes(wanted) ? wanted : items[0];
  const sheet = useRef<HTMLDivElement>(null);
  // On a phone, the sheet may open below the buttons of the bar.
  useEffect(() => {
    if (wanted !== null) sheet.current?.scrollIntoView?.({ block: "nearest" });
  }, [wanted]);
  const look = (item: string) => {
    setWanted(item);
    onLook?.(item);
  };
  const button = (item: string, note: string | null) => (
    <button type="button" aria-label={t(`item.${item}` as MessageKey)} title={t(`item.${item}` as MessageKey)} aria-pressed={item === chosen} onClick={() => look(item)}>
      <ItemDrawing item={item} />
      {note !== null && <span aria-hidden="true">{note}</span>}
    </button>
  );
  return (
    <>
      <div className={seller ? "shelves with-seller" : "shelves"}>
        {seller && <div className="seller">{seller}</div>}
        <ul aria-label={label}>
          {items.map((item) => <li key={item} className={ITEMS[item]!.rarity}>{button(item, tag(item))}</li>)}
        </ul>
        {(special || counter) && (
          <div className="counter">
            {special && <div className="legendary">{button(special.item, special.tag)}</div>}
            {counter}
          </div>
        )}
      </div>
      {chosen !== undefined && (
        <div ref={sheet} className="item-sheet">
          {onCounter ? special.sheet : (
            <ItemCard key={chosen} item={chosen} player={player} progress={progress} facts={facts?.(chosen) ?? []}>
              {(about) => children(chosen, about)}
            </ItemCard>
          )}
        </div>
      )}
    </>
  );
}
