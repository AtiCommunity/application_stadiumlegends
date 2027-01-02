import { useRef, useState } from "react";
import type { TestShortcut } from "../../server/src/api.ts";
import { useLocale } from "./i18n/useLocale.tsx";
import { FlaskIcon } from "./icons.tsx";
import { navigate } from "./navigation.tsx";
import { call } from "./session/api.ts";
import { useSend } from "./useSend.ts";

const GROUPS = {
  player: ["finish", "day", "gift", "energy", "tired", "skills", "popularity", "fame", "reset"],
  shop: ["coins", "stars", "shops", "legendary"],
  club: ["match", "round", "season", "club"],
} as const satisfies Record<string, readonly TestShortcut[]>;

/** Shortcuts of the private test instance. The real game never shows them. */
export function TestTools({ onDone }: { /** Absent without a player: only the e-mails are left. */ onDone?(): void }) {
  const { t } = useLocale();
  const { send, sending, failure } = useSend();
  const [done, setDone] = useState<TestShortcut | null>(null);
  const use = async (action: TestShortcut) => {
    setDone(null);
    if (!await send(() => call("POST", "/api/test", { action }))) return;
    setDone(action);
    onDone?.();
  };
  const panel = useRef<HTMLDetailsElement>(null);
  const openMail = () => send(async () => {
    const { link } = await call<{ link: string }>("GET", "/api/test/mail");
    panel.current!.open = false;
    navigate(link);
  });
  return (
    <details ref={panel} className="test-tools">
      <summary title={t("test.title")}><FlaskIcon /><span>{t("test.title")}</span></summary>
      {onDone && (Object.keys(GROUPS) as (keyof typeof GROUPS)[]).map((group) => (
        <fieldset key={group}>
          <legend>{t(`test.group.${group}`)}</legend>
          <div className="actions">
            {GROUPS[group].map((action) => (
              <button key={action} type="button" className="button plain" aria-disabled={sending} onClick={() => void use(action)}>
                {t(`test.${action}`)}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="actions">
        <button type="button" className="button plain" aria-disabled={sending} onClick={() => void openMail()}>{t("test.mail")}</button>
      </div>
      <p role="status">{done && t("test.done", { action: t(`test.${done}`) })}</p>
      {failure && <p className="failure" role="alert">{t(failure)}</p>}
    </details>
  );
}
