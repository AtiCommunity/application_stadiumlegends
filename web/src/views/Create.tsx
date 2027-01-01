import { useRef, useState, type SyntheticEvent } from "react";
import { randomLook, type Position } from "../../../server/src/look.ts";
import { Character } from "../character/Character.tsx";
import { Editor } from "../character/Editor.tsx";
import { PositionChoice } from "../character/PositionChoice.tsx";
import { Scene } from "../character/Scene.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { LegalLinks } from "../LegalLinks.tsx";
import { Link } from "../navigation.tsx";
import { usePlayer } from "../session/usePlayer.tsx";
import { useSend } from "../useSend.ts";
import { useTitle } from "../useTitle.ts";

/** First visit: a random player is already there, to change or to take as is. */
export function Create() {
  const { t } = useLocale();
  const { create } = usePlayer();
  const [look, setLook] = useState(() => randomLook(Math.random));
  const [position, setPosition] = useState<Position>("forward");
  const [nickname, setNickname] = useState("");
  const { send, sending, failure } = useSend();
  const input = useRef<HTMLInputElement>(null);
  useTitle();

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    await send(async () => {
      try {
        await create({ nickname, position, look });
      } catch (error) {
        input.current?.focus();
        throw error;
      }
    });
  };

  return (
    <main className="studio">
      <div className="intro">
        <h1>
          <picture>
            <source media="(width >= 768px)" srcSet="/logo.svg" width="876" height="751" />
            <img className="logo" src="/logo-small.svg" width="876" height="354" alt={t("app.name")} />
          </picture>
        </h1>
        <p className="tagline">{t("home.tagline")}</p>
      </div>
      <Scene>
        <Character look={look} label={t("create.drawing")} />
        <button type="button" className="button surprise" onClick={() => setLook(randomLook(Math.random))}>{t("create.surprise")}</button>
      </Scene>
      <form className="panel" onSubmit={submit}>
        <Editor look={look} onChange={setLook} />
        <PositionChoice position={position} onChange={setPosition} />
        <div className="field">
          <label htmlFor="nickname">{t("create.nickname")}</label>
          <input
            ref={input}
            id="nickname"
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
            autoComplete="nickname"
            maxLength={40}
            aria-describedby="nickname-help"
            aria-invalid={failure !== null}
          />
          <div id="nickname-help">
            {failure ? <p className="failure" role="alert">{t(failure)}</p> : <p className="hint">{t("create.nickname.hint")}</p>}
          </div>
        </div>
        <div className="last">
          <button type="submit" className="button big" aria-disabled={sending}>{t("create.submit")}</button>
          <Link className="quiet" href="/login">{t("create.login")}</Link>
        </div>
      </form>
      <LegalLinks />
    </main>
  );
}
