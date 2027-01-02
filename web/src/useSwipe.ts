/** A row, or a column, longer than the screen: it slides under the finger, and always shows the current one. */
import { useLayoutEffect, useRef, useState } from "react";

const calm = () => typeof matchMedia === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches;

/** `current`: changes when another one becomes the current one. `first` and `last`: those in sight, by their place. */
export function useSwipe<E extends HTMLElement>(current: string) {
  const row = useRef<E>(null);
  const shown = useRef(false);
  const [sight, setSight] = useState({ first: 0, last: Number.MAX_SAFE_INTEGER });

  useLayoutEffect(() => {
    const look = () => {
      const frame = row.current!.getBoundingClientRect();
      if (frame.width === 0) return;
      const seen = [...row.current!.children].flatMap((child, place) => {
        const box = child.getBoundingClientRect();
        return box.left >= frame.left - 2 && box.right <= frame.right + 2 && box.top >= frame.top - 2 && box.bottom <= frame.bottom + 2 ? [place] : [];
      });
      const [first = 0, last = Number.MAX_SAFE_INTEGER] = [seen[0], seen.at(-1)];
      setSight((before) => (before.first === first && before.last === last ? before : { first, last }));
    };
    const element = row.current!;
    const settle = () => {
      // The window itself must not move, so not "scrollIntoView".
      const box = element.querySelector("[aria-current], [aria-pressed=true]")?.getBoundingClientRect();
      const frame = element.getBoundingClientRect();
      if (box) {
        element.scrollBy?.({
          left: box.x + box.width / 2 - frame.x - frame.width / 2,
          top: box.y + box.height / 2 - frame.y - frame.height / 2,
          behavior: shown.current && !calm() ? "smooth" : "instant",
        });
      }
      shown.current = true;
      look();
    };
    settle();
    element.addEventListener("scroll", look, { passive: true });
    // Another size, or the phone was turned.
    const turn = () => {
      shown.current = false;
      settle();
    };
    window.addEventListener("resize", turn);
    return () => {
      element.removeEventListener("scroll", look);
      window.removeEventListener("resize", turn);
    };
  }, [current]);

  /** One screen further, or back. */
  const slide = (way: 1 | -1) => {
    const { clientWidth, clientHeight } = row.current!;
    row.current!.scrollBy({ left: way * clientWidth * 0.7, top: way * clientHeight * 0.7, behavior: calm() ? "instant" : "smooth" });
  };
  return { row, sight, slide };
}
