import { POSITIONS, type Position } from "../../../server/src/look.ts";
import { useLocale } from "../i18n/useLocale.tsx";

export function PositionChoice({ position, onChange }: { position: Position; onChange(position: Position): void }) {
  const { t } = useLocale();
  return (
    <fieldset className="positions">
      <legend>{t("position.label")}</legend>
      {POSITIONS.map((choice) => (
        <label key={choice}>
          <input type="radio" name="position" checked={choice === position} onChange={() => onChange(choice)} />
          <span>
            <strong>{t(`position.${choice}`)}</strong>
            <small>{t(`position.${choice}.line`)}</small>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
