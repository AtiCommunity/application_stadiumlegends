/** Goods side by side, as on the shelves of a shop: pressing one opens its sheet below. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocale } from "../i18n/useLocale.tsx";

export interface StandProps {
  /** Null: sold, its place stays empty. */
  items: (string | null)[];
  /** The sheet of this one stays open once it has left its place. */
  keeps?(item: string): boolean;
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

export function Stand({ items, keeps, label, name, drawing, kind, tag, seller, special, counter, onLook, children }: StandProps) {
  const { t } = useLocale();
  const [wanted, setWanted] = useState<string | null>(null);
  const onCounter = special != null && (wanted === special.item || items.length === 0);
  const first = items.find((item) => item !== null);
  const gone = wanted !== null && !items.includes(wanted);
  // After a purchase, nothing takes the place of the sheet: a second press would buy something else.
  const chosen = onCounter ? special.item : !gone ? wanted ?? first : keeps?.(wanted) ? wanted : items.includes(null) ? undefined : first;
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
          {items.map((item, place) => (item === null
            ? <li key={place} className="sold"><div><span className="item-drawing" aria-hidden="true" /><span>{t("shop.sold")}</span></div></li>
            : <li key={item} className={kind(item)}>{button(item, tag(item))}</li>))}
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
