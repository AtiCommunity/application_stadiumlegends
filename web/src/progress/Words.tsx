/** What a player says about themselves, beside their name in the notebook. */
import { useState, type SyntheticEvent } from "react";
import type { Player } from "../../../server/src/api.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { Help } from "../Help.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { PencilIcon } from "../icons.tsx";
import { Popup } from "../Popup.tsx";
import { usePlayer } from "../session/usePlayer.tsx";
import { useSend } from "../useSend.ts";

/** As the others read them, and those of a club too. Cut when there is no room: pressing them shows them whole. */
export function Words({ words }: { words: string }) {
  return <Help name={words} className="words" text={<p>{words}</p>}><q>{words}</q></Help>;
}

/** The reader's own. Pressing them opens what changes them. */
export function OwnWords({ player: { words = "" } }: { player: Player }) {
  const { t } = useLocale();
  const { update } = usePlayer();
  const { send, sending, failure } = useSend();
  const [text, setText] = useState<string | null>(null);
  const save = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (await send(() => update({ words: text ?? "" }))) setText(null);
  };
  return (
    <>
      <button type="button" className="words" aria-label={words ? t("words.change", { words }) : t("words.write")} onClick={() => setText(words)}>
        <PencilIcon /> {words ? <q>{words}</q> : <i>{t("words.write")}</i>}
      </button>
      {text !== null && (
        <Popup small title={t("words.title")} onClose={() => setText(null)}>
          <form className="saying" onSubmit={(event) => void save(event)}>
            <label htmlFor="words">{t("words.label")}</label>
            <textarea id="words" rows={4} maxLength={SETTINGS.club.chat.length} value={text} onChange={(event) => setText(event.target.value)} />
            {failure && <p className="failure" role="alert">{t(failure)}</p>}
            <button type="submit" className="button" aria-disabled={sending}>{t("words.save")}</button>
          </form>
        </Popup>
      )}
    </>
  );
}
