import { useRef } from "react";
import type { TestShortcut } from "../../server/src/api.ts";
import { useLocale } from "./i18n/useLocale.tsx";
import { FlaskIcon } from "./icons.tsx";
import { navigate } from "./navigation.tsx";
import { call } from "./session/api.ts";
import { useSend } from "./useSend.ts";

const SHORTCUTS: TestShortcut[] = ["finish", "day", "coins", "popularity", "match", "round", "season"];

/** Shortcuts of the private test instance. The real game never shows them. */
export function TestTools({ onDone }: { /** Absent without a player: only the e-mails are left. */ onDone?(): void }) {
  const { t } = useLocale();
  const { send, sending, failure } = useSend();
  const use = async (action: TestShortcut) => {
    if (await send(() => call("POST", "/api/test", { action }))) onDone?.();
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
      <div className="actions">
        {onDone && SHORTCUTS.map((action) => (
          <button key={action} type="button" className="button plain" aria-disabled={sending} onClick={() => void use(action)}>
            {t(`test.${action}`)}
          </button>
        ))}
        <button type="button" className="button plain" aria-disabled={sending} onClick={() => void openMail()}>{t("test.mail")}</button>
      </div>
      {failure && <p className="failure" role="alert">{t(failure)}</p>}
    </details>
  );
}
