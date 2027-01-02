/** Why something could not be done: a red line at the very top, above the windows too, as in the original game. What is wrong in a form stays beside its fields instead. */
import { useEffect, useRef, useState } from "react";
import type { MessageKey } from "./i18n/index.ts";
import { useLocale } from "./i18n/useLocale.tsx";

/** Time to read the longest one twice. */
const SHOWN = 8000;

/** Put where the request is made. It leaves by itself, or when pressed. */
export function Refusal({ failure }: { failure: MessageKey | null }) {
  // The same refusal twice in a row is a new one: the request empties it in between.
  return failure && <Line key={failure} failure={failure} />;
}

function Line({ failure }: { failure: MessageKey }) {
  const { t } = useLocale();
  const line = useRef<HTMLParagraphElement>(null);
  const [read, setRead] = useState(false);
  useEffect(() => {
    // Above everything, an open window included.
    line.current?.showPopover?.();
    const timer = setTimeout(() => setRead(true), SHOWN);
    return () => clearTimeout(timer);
  }, []);
  return read ? null : <p ref={line} popover="manual" className="refusal" role="alert" onClick={() => setRead(true)}>{t(failure)}</p>;
}
