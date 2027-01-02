import { useSyncExternalStore } from "react";

/** The same size as `--phone` at the top of phone.css. */
const PHONE = "(width < 560px)";

/** A test without a screen has no sizes: it sees what a computer shows. */
const query = () => (typeof matchMedia === "undefined" ? null : matchMedia(PHONE));

const subscribe = (change: () => void) => {
  const phone = query();
  phone?.addEventListener("change", change);
  return () => phone?.removeEventListener("change", change);
};

/** On a phone held upright, a screen is a page of its own: its scene, then what scrolls below. */
export const usePhone = () => useSyncExternalStore(subscribe, () => query()?.matches ?? false);
