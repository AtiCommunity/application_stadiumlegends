import type { Player } from "../../../server/src/api.ts";
import { PASSING_STYLES, TACKLING_STYLES } from "../../../server/src/game/styles.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { usePlayer } from "../session/usePlayer.tsx";
import { useSend } from "../useSend.ts";

/** How the player passes and tackles, kept as soon as it is chosen. A goalkeeper does neither in a match. */
export function PlayingStyle({ player }: { player: Player }) {
  const { t } = useLocale();
  const { update } = usePlayer();
  const { send, sending, failure } = useSend();
  if (player.position === "goalkeeper") return null;
  return (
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
      {failure && <p className="failure" role="alert">{t(failure)}</p>}
    </div>
  );
}
