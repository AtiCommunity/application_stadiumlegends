import type { ReactNode } from "react";
import { POSITIONS, type Position } from "../../../server/src/look.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { INK } from "./ink.tsx";

/** What tells each position without a word. Decoration only: the name is beside it. */
const SIGNS: Record<Position, ReactNode> = {
  // A goalkeeper's glove.
  goalkeeper: <path d="M14 42V33C8 30 6 24 8 20C11 18 13 21 15 24V11C15 7 20 7 20 11V8C20 4 26 4 26 8V11C26 7 32 7 32 11V15C32 12 37 12 37 16V28C37 32 35 34 34 36V42ZM14 36H34" fill="#ffce1f" />,
  defender: <path d="M24 5C29 9 35 10 41 10C42 25 36 37 24 43C12 37 6 25 7 10C13 10 19 9 24 5ZM24 5V43" fill="#5fb0ff" />,
  // Runs both ways.
  midfielder: <path d="M4 24L16 11V19H32V11L44 24L32 37V29H16V37Z" fill="#9be23c" />,
  // The goal, and the ball in it.
  forward: (
    <>
      <path d="M6 41V9H42V41M6 20H42M6 30H42M18 9V41M30 9V41" fill="none" />
      <circle cx="24" cy="30" r="9" fill="#fff" />
      <path d="M24 25L28.5 28.5L27 34H21L19.5 28.5Z" fill={INK} stroke="none" />
    </>
  ),
};

export const Sign = ({ position }: { position: Position }) => (
  <svg viewBox="0 0 48 48" aria-hidden="true" stroke={INK} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">{SIGNS[position]}</svg>
);

/** The name of a position after its sign, wherever a player's is written. */
export function PositionName({ position }: { position: Position }) {
  const { t } = useLocale();
  return <span className="position"><Sign position={position} />{t(`position.${position}`)}</span>;
}

/** Four round buttons, and what the chosen one is about. */
export function PositionChoice({ position, onChange }: { position: Position; onChange(position: Position): void }) {
  const { t } = useLocale();
  return (
    <fieldset className="roles">
      <legend>{t("position.label")}</legend>
      {POSITIONS.map((choice) => (
        <label key={choice}>
          <input type="radio" name="position" checked={choice === position} onChange={() => onChange(choice)} />
          <Sign position={choice} />
          <span>
            <strong>{t(`position.${choice}`)}</strong>
            <small>{t(`position.${choice}.line`)}</small>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
