/** Goods side by side, as on the shelves of a shop: pressing one opens its sheet below. */
import { useEffect, useRef, useState, type ReactNode } from "react";

export interface StandProps {
  items: string[];
  label: string;
  name(item: string): string;
  drawing(item: string): ReactNode;
  /** Gives its colour to the place of an item. */
  kind(item: string): string;
  /** Written under the drawing, in very few letters. */
  tag(item: string): string | null;
  /** Who stands between the shelves. */
  seller?: ReactNode;
  /** On the counter, in front of the seller, with its own sheet. */
  special?: { item: string; tag: string | null; sheet: ReactNode } | null;
  /** Under what is on the counter. */
  counter?: ReactNode;
  /** Told which item was pressed. */
  onLook?(item: string): void;
  /** The sheet of the chosen one. */
  children(item: string): ReactNode;
}

export function Stand({ items, label, name, drawing, kind, tag, seller, special, counter, onLook, children }: StandProps) {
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
    <button type="button" aria-label={name(item)} title={name(item)} aria-pressed={item === chosen} onClick={() => look(item)}>
      {drawing(item)}
      {note !== null && <span aria-hidden="true">{note}</span>}
    </button>
  );
  return (
    <>
      <div className={seller ? "shelves with-seller" : "shelves"}>
        {seller && <div className="seller">{seller}</div>}
        <ul aria-label={label}>
          {items.map((item) => <li key={item} className={kind(item)}>{button(item, tag(item))}</li>)}
        </ul>
        {(special || counter) && (
          <div className="counter">
            {special && <div className="legendary">{button(special.item, special.tag)}</div>}
            {counter}
          </div>
        )}
      </div>
      {chosen !== undefined && <div ref={sheet} className="item-sheet">{onCounter ? special.sheet : children(chosen)}</div>}
    </>
  );
}
