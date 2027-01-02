import { useState, type SyntheticEvent } from "react";
import type { Club } from "../../../server/src/api.ts";
import { COLOURS, SHAPE_COUNT, SYMBOLS, type CrestDesign } from "../../../server/src/content/clubs.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { SideScene } from "../character/SideScene.tsx";
import { CrestMaker } from "../clubs/CrestMaker.tsx";
import { OpenChoice } from "../clubs/OpenChoice.tsx";
import { SignFirst } from "../clubs/SignFirst.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { Link, navigate } from "../navigation.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { call } from "../session/api.ts";
import { usePlayer } from "../session/usePlayer.tsx";
import { useSend } from "../useSend.ts";
import { useTitle } from "../useTitle.ts";

const any = (count: number) => Math.floor(Math.random() * count);
const randomCrest = () => ({ shape: any(SHAPE_COUNT), colours: any(COLOURS.length), symbol: SYMBOLS[any(SYMBOLS.length)]! }) as CrestDesign;

/** Founds a club: its crest, its name, and who may come in. */
export function NewClub({ guest }: { guest: boolean }) {
  const { t } = useLocale();
  const { enter } = usePlayer();
  const { refresh } = useProgress();
  const { send, sending, failure } = useSend();
  const [crest, setCrest] = useState(randomCrest);
  const [name, setName] = useState("");
  const [open, setOpen] = useState(true);
  useTitle(t("found.title"));

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    const founded = await send(async () => enter(await call<Club>("POST", "/api/clubs", { name, crest, open })));
    if (!founded) return;
    // The first club is free, the next ones are not.
    void refresh();
    navigate("/club");
  };

  return (
    <main className="clubs">
      <SideScene crests={guest ? [] : [crest]} />
      <div className="intro">
        <h1>{t("found.title")}</h1>
        <p className="tagline">{t("found.text", { coins: SETTINGS.club.price })}</p>
      </div>
      {guest ? <SignFirst /> : (
        <form className="panel" onSubmit={submit}>
          <CrestMaker design={crest} onChange={setCrest} />
          <div className="field">
            <label htmlFor="club-name">{t("found.name")}</label>
            <input
              id="club-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="off"
              maxLength={40}
              aria-describedby="club-name-hint"
              aria-invalid={failure?.startsWith("error.club_name") ?? false}
            />
            <p className="hint" id="club-name-hint">{t("found.name.hint")}</p>
          </div>
          <OpenChoice open={open} onChange={setOpen} />
          {failure && <p className="failure" role="alert">{t(failure)}</p>}
          <div className="last">
            <button type="submit" className="button big" aria-disabled={sending}>{t("found.submit")}</button>
            <Link className="quiet" href="/clubs">{t("clubs.others")}</Link>
          </div>
        </form>
      )}
      {guest && <Link className="quiet" href="/clubs">{t("clubs.others")}</Link>}
    </main>
  );
}
