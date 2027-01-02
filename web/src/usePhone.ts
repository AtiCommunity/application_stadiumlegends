import { useSyncExternalStore } from "react";

/** The same size as `--phone` at the top of phone.css. */
const PHONE = "(width < 560px)";
/** Or held on its side, where the bar stands along the left edge. */
const SMALL = "(width < 560px) or (height < 480px)";

/** A test without a screen has no sizes: it sees what a computer shows. */
const matches = (query: string) => typeof matchMedia !== "undefined" && matchMedia(query).matches;

const subscribe = (change: () => void) => {
  window.addEventListener("resize", change);
  return () => window.removeEventListener("resize", change);
};

/** On a phone held upright, a screen is a page of its own: its scene, then what scrolls below. */
export const usePhone = () => useSyncExternalStore(subscribe, () => matches(PHONE));

/** On a phone, upright or not, the round buttons slide under the finger. */
export const useSmall = () => useSyncExternalStore(subscribe, () => matches(SMALL));

/** Brings a row of a long board in sight. On a phone the page moves with it: no more than it takes, for its scene to open the page. */
export function showRow(row: Element | null) {
  // Nothing returned: recent browsers answer a promise, which React would take for a clean-up.
  row?.scrollIntoView?.({ block: matches(PHONE) ? "nearest" : "center" });
}
