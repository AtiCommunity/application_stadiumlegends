import { COLOURS, SHAPE_COUNT, SYMBOLS, type CrestDesign } from "../../../server/src/content/clubs.ts";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Crest } from "../matches/Crest.tsx";

/** What can change, and in how many ways. */
const PARTS = [["shape", SHAPE_COUNT], ["colours", COLOURS.length], ["symbol", SYMBOLS.length]] as const;

/** The crest, and one row per part with an arrow on each side, like the editor of faces. */
export function CrestMaker({ design, onChange }: { design: CrestDesign; onChange(design: CrestDesign): void }) {
  const { t } = useLocale();
  const at = { ...design, symbol: SYMBOLS.indexOf(design.symbol) };
  const turn = (part: keyof CrestDesign, step: number, count: number) => {
    const next = (at[part] + step + count) % count;
    onChange({ ...design, [part]: part === "symbol" ? SYMBOLS[next]! : next });
  };
  return (
    <div className="crest-maker">
      <Crest design={design} />
      <ul className="features">
        {PARTS.map(([part, count]) => {
          const name = t(`crest.${part}`);
          return (
            <li key={part}>
              <button type="button" className="arrow" aria-label={t("look.previous", { feature: name })} onClick={() => turn(part, -1, count)}>◀</button>
              <span>
                {name}
                <output aria-live="polite">{part === "symbol" ? t(`symbol.${design.symbol}` as MessageKey) : `${at[part] + 1} / ${count}`}</output>
              </span>
              <button type="button" className="arrow" aria-label={t("look.next", { feature: name })} onClick={() => turn(part, 1, count)}>▶</button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
