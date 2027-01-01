import { useLocale } from "../i18n/useLocale.tsx";

/** Who may come in: everyone, or those who were accepted. */
export function OpenChoice({ open, onChange }: { open: boolean; onChange(open: boolean): void }) {
  const { t } = useLocale();
  return (
    <fieldset className="positions">
      <legend>{t("club.door")}</legend>
      {([[true, "club.open"], [false, "club.closed"]] as const).map(([choice, name]) => (
        <label key={name}>
          <input type="radio" name="open" checked={choice === open} onChange={() => onChange(choice)} />
          <span>
            <strong>{t(name)}</strong>
            <small>{t(`${name}.text`)}</small>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
