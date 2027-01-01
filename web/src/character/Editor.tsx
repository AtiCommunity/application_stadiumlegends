import { FEATURES, LOOK_OPTIONS, type Feature, type Look } from "../../../server/src/look.ts";
import { useLocale } from "../i18n/useLocale.tsx";

/** One row per feature, with an arrow on each side. */
export function Editor({ look, onChange }: { look: Look; onChange(look: Look): void }) {
  const { t } = useLocale();
  const turn = (feature: Feature, step: number) => {
    const count = LOOK_OPTIONS[feature];
    onChange({ ...look, [feature]: (look[feature] + step + count) % count });
  };
  return (
    <ul className="features">
      {FEATURES.map((feature) => {
        const name = t(`look.${feature}`);
        return (
          <li key={feature}>
            <button type="button" className="arrow" aria-label={t("look.previous", { feature: name })} onClick={() => turn(feature, -1)}>◀</button>
            <span>
              {name}
              <output aria-live="polite">{`${look[feature] + 1} / ${LOOK_OPTIONS[feature]}`}</output>
            </span>
            <button type="button" className="arrow" aria-label={t("look.next", { feature: name })} onClick={() => turn(feature, 1)}>▶</button>
          </li>
        );
      })}
    </ul>
  );
}
