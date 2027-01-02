import type { ReactNode } from "react";
import { randomLook, type Look, type Position } from "../../../server/src/look.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { DiceIcon } from "../icons.tsx";
import { PositionChoice } from "./PositionChoice.tsx";
import { Scene } from "./Scene.tsx";

/** The player with the positions at the side, and a button that draws another look at random. */
export function Studio({ position, onPosition, onLook, children }: {
  position: Position;
  onPosition(position: Position): void;
  onLook(look: Look): void;
  children: ReactNode;
}) {
  const { t } = useLocale();
  return (
    <Scene>
      <PositionChoice position={position} onChange={onPosition} />
      {children}
      <button type="button" className="surprise" title={t("create.surprise")} onClick={() => onLook(randomLook(Math.random))}>
        <DiceIcon />
        <span>{t("create.surprise")}</span>
      </button>
    </Scene>
  );
}
