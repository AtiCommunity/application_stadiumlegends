import type { TestShortcut } from "../../server/src/api.ts";
import { useLocale } from "./i18n/useLocale.tsx";
import { call } from "./session/api.ts";
import { useSend } from "./useSend.ts";

const SHORTCUTS: TestShortcut[] = ["finish", "day", "coins", "popularity", "match", "round", "season"];

/** Shortcuts of the private test instance. The real game never shows them. */
export function TestTools({ onDone }: { onDone(): void }) {
  const { t } = useLocale();
  const { send, sending, failure } = useSend();
  const use = async (action: TestShortcut) => {
    if (await send(() => call("POST", "/api/test", { action }))) onDone();
  };
  return (
    <details className="test-tools">
      <summary>{t("test.title")}</summary>
      <div className="actions">
        {SHORTCUTS.map((action) => (
          <button key={action} type="button" className="button plain" aria-disabled={sending} onClick={() => void use(action)}>
            {t(`test.${action}`)}
          </button>
        ))}
      </div>
      {failure && <p className="failure" role="alert">{t(failure)}</p>}
    </details>
  );
}
