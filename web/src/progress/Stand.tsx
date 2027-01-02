/** Goods side by side. Those of a seller stay on their shelves: what they are shows in a bubble next to them. Otherwise, pressing one opens its sheet below. */
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent as Pointer, type ReactNode } from "react";
import { Folders } from "../Folders.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { CoinIcon } from "../icons.tsx";
import { usePhone } from "../usePhone.ts";

/** How far an item is pulled before it leaves its shelf, in pixels: a shaky finger only presses. */
const PULL = 8;

/** How far above a finger the item is held, in pixels: under it, nobody would see it. */
const LIFT = 56;

const liftOf = ({ pointerType }: Pointer) => (pointerType === "touch" ? LIFT : 0);
/** Is the item, or the finger that holds it, on the player? */
const onPlayer = (event: Pointer) => [0, liftOf(event)].some((lift) => document.elementFromPoint(event.clientX, event.clientY - lift)?.closest(".player-sheet"));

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
  /** Behind the seller and the shelves. */
  setting?: ReactNode;
  /** In front of the seller. */
  counter?: ReactNode;
  /** On a phone: the name of the folder of the goods, when it is not their label. */
  folder?: string;
  /** On a phone, where the goods stand below the scene: what one of them does, in a few words on its card. */
  effect?(item: string): string;
  /** On a phone: the player, behind a folder of their own. */
  customer?: ReactNode;
  /** Told which item shows what it is. */
  onLook?(item: string | null): void;
  /** An item was dropped on the player, or pressed twice. False when there is something to read or to answer first: its bubble then opens. */
  onDrop?(item: string): boolean;
  /** The last one is still on its way to the server: what is dropped meanwhile waits for its turn. */
  busy?: boolean;
  /** What the chosen one is, and what can be done with it. */
  children(item: string): ReactNode;
}

export function Stand({ items, label, name, drawing, kind, tag, seller, setting, counter, folder = label, effect, customer, onLook, onDrop, busy = false, children }: StandProps) {
  const { t } = useLocale();
  /** The goods are cards there, below the seller when there is one, and what one of them is comes up from the bottom. */
  const paged = usePhone();
  const [side, setSide] = useState<"goods" | "customer">("goods");
  const [pressed, setPressed] = useState<string | null>(null);
  /** Under the mouse: a glance, without buttons, until it is pressed. */
  const [glanced, setGlanced] = useState<string | null>(null);
  /** In the hand of the player, above the screen. */
  const [held, setDragged] = useState<{ item: string; x: number; y: number; over: boolean } | null>(null);
  const pull = useRef<{ item: string; x: number; y: number; far: boolean } | null>(null);
  /** The browser may still say that an item was pressed when it was only let go. */
  const letGo = useRef(false);
  /** Dropped while the seller was busy. */
  const [waiting, setWaiting] = useState<string[]>([]);
  const here = (item: string | null) => (item !== null && items.includes(item) ? item : null);
  // Gone from the shelves, gone from the hand.
  const dragged = held && here(held.item) ? held : null;
  const chosen = here(pressed) ?? (seller || paged ? null : items.find((item) => item !== null) ?? null);
  const shown = here(dragged?.item ?? null) ?? chosen ?? here(glanced);
  const sheet = useRef<HTMLDivElement>(null);
  // On a phone, it may open below the buttons of the bar.
  useEffect(() => {
    if (pressed !== null && !paged) sheet.current?.scrollIntoView?.({ block: "nearest" });
  }, [pressed, paged]);
  // A bubble taller than what is left below its item climbs, over the player: the window never grows. What it says may change at any time.
  useLayoutEffect(() => {
    const bubble = sheet.current;
    const shelves = bubble?.closest(".with-seller");
    if (!bubble || !shelves || paged) return;
    bubble.style.marginTop = "";
    const below = bubble.getBoundingClientRect().bottom - shelves.getBoundingClientRect().bottom;
    if (below > 0) bubble.style.marginTop = `${-below}px`;
  });
  useEffect(() => onLook?.(shown), [shown, onLook]);

  // A press anywhere else closes the bubble, and so does the Escape key.
  const bubble = (seller !== undefined || paged) && chosen !== null;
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

  /** Bought at once, or its bubble opens. */
  const drop = (item: string) => {
    if (busy) setWaiting([...waiting.filter((other) => other !== item), item]);
    else setPressed(onDrop!(item) ? null : item);
  };
  useEffect(() => {
    const [next, ...others] = waiting;
    if (busy || next === undefined) return;
    setWaiting(others);
    if (here(next)) drop(next);
  });

  /** On a small phone the bubble hides the other shelf: pressing what it says closes it. */
  const dismiss = ({ target }: MouseEvent) => {
    if (!(target as Element).closest("button, form")) setPressed(null);
  };
  const move = (event: Pointer) => {
    const { clientX: x, clientY: y } = event;
    const from = pull.current;
    if (!from) return;
    if (!from.far) {
      if (Math.hypot(x - from.x, y - from.y) < PULL) return;
      from.far = true;
      setPressed(null);
      setGlanced(null);
    }
    setDragged({ item: from.item, x, y: y - liftOf(event), over: onPlayer(event) });
  };
  /** Whatever happens next, nothing is held any more: no browser promises a click after this. */
  const release = (event: Pointer) => {
    const from = pull.current;
    pull.current = null;
    setDragged(null);
    letGo.current = from?.far ?? false;
    if (from?.far && here(from.item) && onPlayer(event)) drop(from.item);
  };
  const press = (item: string, { detail: times }: MouseEvent) => {
    // A keyboard presses zero times.
    const far = letGo.current && times > 0;
    letGo.current = false;
    // The second press of a double click does not close what the first one opened.
    if (!far) setPressed((seller || paged) && item === chosen && times < 2 ? null : item);
  };
  const button = (item: string) => {
    const note = tag(item);
    return (
      <button
        type="button"
        aria-label={name(item)}
        title={seller || paged ? undefined : name(item)}
        aria-pressed={item === chosen}
        onClick={(event) => press(item, event)}
        onPointerEnter={({ pointerType }) => pointerType === "mouse" && setGlanced(item)}
        onPointerLeave={() => setGlanced(null)}
        {...onDrop && {
          onDoubleClick: () => drop(item),
          onPointerDown: ({ button, clientX: x, clientY: y, pointerId, currentTarget }: Pointer) => {
            // There, a finger that moves scrolls the page.
            if (paged) return;
            // A quick pull leaves the item at once: its moves must still come here.
            currentTarget.setPointerCapture?.(pointerId);
            letGo.current = false;
            pull.current = button === 0 ? { item, x, y, far: false } : null;
          },
          onPointerMove: move,
          onPointerUp: release,
          onPointerCancel: () => {
            pull.current = null;
            setDragged(null);
          },
        }}
      >
        {drawing(item)}
        {paged && <b aria-hidden="true">{name(item)}</b>}
        {paged && effect && <small aria-hidden="true">{effect(item)}</small>}
        {note !== null && <span aria-hidden="true">{paged && Number(note) > 0 && <CoinIcon />}{note}</span>}
      </button>
    );
  };
  const goods = (
    <ul aria-label={label}>
      {items.map((item, place) => (item === null
        ? <li key={place} className="sold"><div><span className="item-drawing" aria-hidden="true" /><span>{t("shop.sold")}</span></div></li>
        : (
          <li key={item} className={kind(item)}>
            {button(item)}
            {(seller || paged) && !dragged && item === shown && (
              <div ref={sheet} className="bubble" inert={item !== chosen} onClick={dismiss}>
                {paged && drawing(item)}
                {children(item)}
                {paged && <button type="button" className="close" aria-label={t("popup.close")} onClick={() => setPressed(null)}>×</button>}
              </div>
            )}
          </li>
        )))}
    </ul>
  );
  if (paged && !seller) return <div className="shelves cards">{goods}</div>;
  if (paged) {
    return (
      <div className="stall">
        <div className="stage-front" aria-hidden="true">{setting}<div className="seller">{seller}</div></div>
        <Folders<"goods" | "customer"> label={label} current={side} onOpen={setSide} folders={[["goods", folder], ["customer", t("shop.customer")]]} />
        {side === "customer" ? customer : <div className="shelves cards">{goods}{counter}</div>}
      </div>
    );
  }
  return (
    <>
      <div className={seller ? "shelves with-seller" : "shelves"}>
        {setting}
        {seller && <div className="seller">{seller}</div>}
        {goods}
        {counter && <div className="counter">{counter}</div>}
        {dragged && <div className={dragged.over ? "dragged over" : "dragged"} style={{ left: dragged.x, top: dragged.y }}>{drawing(dragged.item)}</div>}
      </div>
      {!seller && shown !== null && <div ref={sheet} className="item-sheet">{children(shown)}</div>}
    </>
  );
}
