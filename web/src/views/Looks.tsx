import { useState, type SyntheticEvent } from "react";
import type { Player } from "../../../server/src/api.ts";
import { repairLook } from "../../../server/src/look.ts";
import { Character } from "../character/Character.tsx";
import { Editor } from "../character/Editor.tsx";
import { NationalityChoice } from "../character/Nationality.tsx";
import { Studio } from "../character/Studio.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { shirtOn } from "../matches/shirts.ts";
import { Refusal } from "../Refusal.tsx";
import { usePlayer } from "../session/usePlayer.tsx";
import { useSend } from "../useSend.ts";

/** Changes the face, the position and the country of the player. `onDone` once it is kept, or given up. */
export function Looks({ player, onDone }: { player: Player; onDone(): void }) {
  const { t } = useLocale();
  const { update } = usePlayer();
  const [look, setLook] = useState(() => repairLook(player.look));
  const [position, setPosition] = useState(player.position);
  const [nationality, setNationality] = useState(player.nationality);
  const { send, sending, failure } = useSend();

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (await send(() => update({ look, position, ...(nationality ? { nationality } : {}) }))) onDone();
  };

  return (
    <>
      <Studio position={position} onPosition={setPosition} onLook={setLook}>
        <Character look={look} shirt={shirtOn(player)} label={player.nickname} />
      </Studio>
      <form className="panel" onSubmit={submit}>
        <Editor look={look} onChange={setLook} />
        <NationalityChoice country={nationality} onChange={setNationality} />
        <Refusal failure={failure} />
        <div className="last">
          <button type="submit" className="button" aria-disabled={sending}>{t("look.save")}</button>
          <button type="button" className="quiet" onClick={onDone}>{t("look.cancel")}</button>
        </div>
      </form>
    </>
  );
}
