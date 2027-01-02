import { useState } from "react";
import type { Player } from "../../../server/src/api.ts";
import { PASSING_STYLES, TACKLING_STYLES } from "../../../server/src/game/styles.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Popup } from "../Popup.tsx";
import { Refusal } from "../Refusal.tsx";
import { usePlayer } from "../session/usePlayer.tsx";
import { useSend } from "../useSend.ts";

/** A line of the notebook: how the player passes and tackles. Pressing it opens the choice, kept at once. A goalkeeper does neither in a match. */
export function PlayingStyle({ player }: { player: Player }) {
  const { t } = useLocale();
  const { update } = usePlayer();
  const { send, sending, failure } = useSend();
  const [open, setOpen] = useState(false);
  if (player.position === "goalkeeper") return null;
  const passing = t(`style.line.${player.passingStyle}`);
  const tackling = t(`style.line.${player.tacklingStyle}`);
  return (
    <div>
      <dt>{t("style.label")}</dt>
      <dd>
        <button type="button" className="written" aria-label={t("style.change", { passing, tackling })} onClick={() => setOpen(true)}>{passing}, {tackling}</button>
        {open && (
          <Popup small title={t("style.title")} onClose={() => setOpen(false)}>
            <div className="playing-style">
              <label>
                {t("style.passing")}
                <select value={player.passingStyle} disabled={sending} onChange={({ target }) => void send(() => update({ passingStyle: PASSING_STYLES.find((style) => style === target.value)! }))}>
                  {PASSING_STYLES.map((style) => <option key={style} value={style}>{t(`style.passing.${style}`)}</option>)}
                </select>
              </label>
              <label>
                {t("style.tackling")}
                <select value={player.tacklingStyle} disabled={sending} onChange={({ target }) => void send(() => update({ tacklingStyle: TACKLING_STYLES.find((style) => style === target.value)! }))}>
                  {TACKLING_STYLES.map((style) => <option key={style} value={style}>{t(`style.tackling.${style}`)}</option>)}
                </select>
              </label>
              <Refusal failure={failure} />
            </div>
          </Popup>
        )}
      </dd>
    </div>
  );
}
