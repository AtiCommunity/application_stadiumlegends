/** Goods side by side. Those of a seller stay on their shelves: what they are shows in a bubble next to them. Otherwise, pressing one opens its sheet below. */
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { useLocale } from "../i18n/useLocale.tsx";

export interface StandProps {
  /** Null: sold, its place stays empty. */
  items: (string | null)[];
  label: string;
  name(item: string): string;
  drawing(item: string): ReactNode;
  /** Gives its colour to the place of an item. */
  kind(item: string): string;
  /** Written under the drawing, in very few letters. */
  tag(item: string): string | null;
  /** Who stands between the shelves. */
  seller?: ReactNode;
  /** In front of the seller. */
  counter?: ReactNode;
  /** Told which item shows what it is. */
  onLook?(item: string | null): void;
  /** What the chosen one is, and what can be done with it. */
  children(item: string): ReactNode;
}

export function Stand({ items, label, name, drawing, kind, tag, seller, counter, onLook, children }: StandProps) {
  const { t } = useLocale();
  const [pressed, setPressed] = useState<string | null>(null);
  /** Under the mouse: a glance, without buttons, until it is pressed. */
  const [glanced, setGlanced] = useState<string | null>(null);
  const here = (item: string | null) => (item !== null && items.includes(item) ? item : null);
  const chosen = here(pressed) ?? (seller ? null : items.find((item) => item !== null) ?? null);
  const shown = chosen ?? here(glanced);
  const sheet = useRef<HTMLDivElement>(null);
  // On a phone, it may open below the buttons of the bar.
  useEffect(() => {
    if (pressed !== null) sheet.current?.scrollIntoView?.({ block: "nearest" });
  }, [pressed]);
  useEffect(() => onLook?.(shown), [shown, onLook]);

  // A press anywhere else closes the bubble, and so does the Escape key.
  const bubble = seller !== undefined && chosen !== null;
  useEffect(() => {
    if (!bubble) return;
    const press = ({ target }: PointerEvent) => {
      if (!sheet.current?.parentElement?.contains(target as Node)) setPressed(null);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPressed(null);
    };
    document.addEventListener("pointerdown", press);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", press);
      document.removeEventListener("keydown", key);
    };
  }, [bubble]);

  /** On a small phone the bubble hides the other shelf: pressing what it says closes it. */
  const dismiss = ({ target }: MouseEvent) => {
    if (!(target as Element).closest("button, form")) setPressed(null);
  };
  const button = (item: string) => {
    const note = tag(item);
    return (
      <button
        type="button"
        aria-label={name(item)}
        title={seller ? undefined : name(item)}
        aria-pressed={item === chosen}
        onClick={() => setPressed(seller && item === chosen ? null : item)}
        onPointerEnter={({ pointerType }) => pointerType === "mouse" && setGlanced(item)}
        onPointerLeave={() => setGlanced(null)}
      >
        {drawing(item)}
        {note !== null && <span aria-hidden="true">{note}</span>}
      </button>
    );
  };
  return (
    <>
      <div className={seller ? "shelves with-seller" : "shelves"}>
        {seller && <div className="seller">{seller}</div>}
        <ul aria-label={label}>
          {items.map((item, place) => (item === null
            ? <li key={place} className="sold"><div><span className="item-drawing" aria-hidden="true" /><span>{t("shop.sold")}</span></div></li>
            : (
              <li key={item} className={kind(item)}>
                {button(item)}
                {seller && item === shown && <div ref={sheet} className="bubble" inert={item !== chosen} onClick={dismiss}>{children(item)}</div>}
              </li>
            )))}
        </ul>
        {counter && <div className="counter">{counter}</div>}
      </div>
      {!seller && shown !== null && <div ref={sheet} className="item-sheet">{children(shown)}</div>}
    </>
  );
}
