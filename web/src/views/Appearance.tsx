import { useState, type SyntheticEvent } from "react";
import type { Player } from "../../../server/src/api.ts";
import { randomLook, repairLook } from "../../../server/src/look.ts";
import { Character } from "../character/Character.tsx";
import { Editor } from "../character/Editor.tsx";
import { PositionChoice } from "../character/PositionChoice.tsx";
import { Scene } from "../character/Scene.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { Link, navigate } from "../navigation.tsx";
import { usePlayer } from "../session/usePlayer.tsx";
import { useSend } from "../useSend.ts";
import { useTitle } from "../useTitle.ts";
import { Sides } from "./Sides.tsx";

export function Appearance({ player }: { player: Player }) {
  const { t } = useLocale();
  const { update } = usePlayer();
  const [look, setLook] = useState(() => repairLook(player.look));
  const [position, setPosition] = useState(player.position);
  const { send, sending, failure } = useSend();
  useTitle(t("look.title"));

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (await send(() => update({ look, position }))) navigate("/");
  };

  return (
    <main className="studio">
      <div className="intro">
        <h1>{t("look.title")}</h1>
        <Sides />
      </div>
      <Scene>
        <Character look={look} outfit={player.outfit} label={player.nickname} />
        <button type="button" className="button surprise" onClick={() => setLook(randomLook(Math.random))}>{t("create.surprise")}</button>
      </Scene>
      <form className="panel" onSubmit={submit}>
        <Editor look={look} onChange={setLook} />
        <PositionChoice position={position} onChange={setPosition} />
        {failure && <p className="failure" role="alert">{t(failure)}</p>}
        <div className="last">
          <button type="submit" className="button" aria-disabled={sending}>{t("look.save")}</button>
          <Link className="quiet" href="/">{t("look.cancel")}</Link>
        </div>
      </form>
    </main>
  );
}
