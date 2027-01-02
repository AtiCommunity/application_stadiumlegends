import type { ReactNode } from "react";
import { randomLook, type Look, type Position } from "../../../server/src/look.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { PositionChoice } from "./PositionChoice.tsx";
import { Scene } from "./Scene.tsx";

/** The player between two big arrows, each of which draws another face, with the positions at the side. */
export function Studio({ position, onPosition, onLook, children }: {
  position: Position;
  onPosition(position: Position): void;
  onLook(look: Look): void;
  children: ReactNode;
}) {
  const { t } = useLocale();
  const arrow = (side: "before" | "after") => (
    <button type="button" className={`surprise ${side}`} aria-label={t("create.surprise")} title={t("create.surprise")} onClick={() => onLook(randomLook(Math.random))}>
      <svg viewBox="0 0 40 56" aria-hidden="true"><path d={side === "before" ? "M34 5L6 28L34 51Z" : "M6 5L34 28L6 51Z"} /></svg>
    </button>
  );
  return (
    <Scene>
      <PositionChoice position={position} onChange={onPosition} />
      {arrow("before")}
      {children}
      {arrow("after")}
    </Scene>
  );
}
