/** What something on the screen is for. Under the mouse it shows by itself, as in the original game; a finger or the keyboard presses what it is about. */
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Between the bubble and the edges of the window, in pixels. */
const MARGIN = 8;
const WIDTH = 320;

/** In the window, on the side of `spot` that has more room. */
function beside(spot: DOMRect): CSSProperties {
  const width = Math.min(WIDTH, innerWidth - 2 * MARGIN);
  const left = Math.max(MARGIN, Math.min(spot.left + (spot.width - width) / 2, innerWidth - width - MARGIN));
  const below = innerHeight - spot.bottom > spot.top;
  return { width, left, ...below ? { top: spot.bottom + MARGIN } : { bottom: innerHeight - spot.top + MARGIN } };
}

/** `children`: what is explained, in a box that can be laid out. `name`: what the button is called. `as`: the element of the box. */
export function Help({ name, text, className = "", as = "div", children }: { name: string; text: ReactNode; className?: string; as?: "div" | "li"; children: ReactNode }) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const [pressed, setPressed] = useState(false);
  const [under, setUnder] = useState(false);
  const shown = pressed || under;
  // Both take the same properties.
  const Box = as as "div";

  useEffect(() => {
    if (!shown) return;
    const close = () => {
      setPressed(false);
      setUnder(false);
    };
    const press = ({ target }: PointerEvent) => !box.current?.contains(target as Node) && close();
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // The window it may be in stays open.
      event.preventDefault();
      close();
    };
    document.addEventListener("pointerdown", press);
    document.addEventListener("keydown", key);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("pointerdown", press);
      document.removeEventListener("keydown", key);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [shown]);

  return (
    <Box
      ref={box}
      className={`help ${className}`}
      onPointerEnter={({ pointerType }) => pointerType === "mouse" && setUnder(true)}
      onPointerLeave={() => setUnder(false)}
    >
      {children}
      <button type="button" aria-label={name} aria-expanded={shown} aria-describedby={shown ? id : undefined} onClick={() => setPressed(!pressed)} />
      {shown && createPortal(
        <div id={id} role="tooltip" className="tip" style={beside(box.current!.getBoundingClientRect())}>{text}</div>,
        // Above a window, when it is in one.
        box.current!.closest("dialog") ?? document.body,
      )}
    </Box>
  );
}
