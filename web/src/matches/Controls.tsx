/** Under the scene: stop, start again, go faster, or go to the end. */
import type { ReactNode } from "react";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import type { Order, Story } from "./useStory.ts";

const SIGNS = {
  pause: <path d="M-10-12H-3V12H-10ZM3-12H10V12H3Z" />,
  resume: <path d="M-8-13L13 0L-8 13Z" />,
  restart: <path d="M0-12A12 12 0 1 1-11-5L-6-3A7 7 0 1 0 0-7V-1L-11-9.5L0-18Z" />,
  skip: <path d="M-13-12L-1-2V-12L10-2V-12H14V12H10V2L-1 12V2L-13 12Z" />,
} as const;

export function Controls({ story: { mode, paused, speed }, over, onOrder }: {
  story: Story;
  /** The real match is over: its result can be seen. */
  over: boolean;
  onOrder(order: Order): void;
}) {
  const { t } = useLocale();
  const button = (order: Order, label: MessageKey, sign: ReactNode) => (
    <button type="button" aria-label={t(label, { speed })} title={t(label, { speed })} onClick={() => onOrder(order)}>{sign}</button>
  );
  const drawn = (order: keyof typeof SIGNS, label: MessageKey) =>
    button(order, label, <svg viewBox="-20 -20 40 40" aria-hidden="true" fill="currentColor">{SIGNS[order]}</svg>);
  return (
    <div className="match-controls" role="group" aria-label={t("match.controls")}>
      {drawn("restart", "match.restart")}
      {/* The same button either way: the focus stays on it. */}
      {paused ? drawn("resume", "match.resume") : drawn("pause", "match.pause")}
      {mode === "replay" && button("faster", "match.speed", `×${speed}`)}
      {mode === "replay" && drawn("skip", over ? "match.skip" : "match.catchUp")}
    </div>
  );
}
