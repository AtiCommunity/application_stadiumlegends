import { useRef, useState } from "react";
import type { TestGain, TestShortcut } from "../../server/src/api.ts";
import { useLocale } from "./i18n/useLocale.tsx";
import { FlaskIcon } from "./icons.tsx";
import { navigate } from "./navigation.tsx";
import { call } from "./session/api.ts";
import { useSend } from "./useSend.ts";

/** In levels for the popularity. */
const GAINS: [TestGain, number[]][] = [
  ["coins", [1_000, 100_000, 10_000_000]],
  ["stars", [10, 100, 1_000]],
  ["skills", [50, 500, 5_000]],
  ["form", [50, 500, 5_000]],
  ["popularity", [1, 10, 100]],
];
const GROUPS = {
  player: ["finish", "day", "gift", "energy", "tired", "reset"],
  shop: ["shops", "legendary"],
  club: ["match", "round", "season", "club"],
} as const satisfies Record<string, readonly TestShortcut[]>;

/** Shortcuts of the private test instance. The real game never shows them. */
export function TestTools({ onDone }: { /** Absent without a player: only the e-mails are left. */ onDone?(): void }) {
  const { t, locale } = useLocale();
  const { send, sending, failure } = useSend();
  const [done, setDone] = useState<string | null>(null);
  const use = async (label: string, path: string, body: object) => {
    setDone(null);
    if (!await send(() => call("POST", path, body))) return;
    setDone(label);
    onDone?.();
  };
  const shown = (amount: number) =>
    new Intl.NumberFormat(locale, { signDisplay: "always", notation: amount < 1_000_000 ? "standard" : "compact" }).format(amount);
  const panel = useRef<HTMLDetailsElement>(null);
  const openMail = () => send(async () => {
    const { link } = await call<{ link: string }>("GET", "/api/test/mail");
    panel.current!.open = false;
    navigate(link);
  });
  return (
    <details ref={panel} className="test-tools">
      <summary title={t("test.title")}><FlaskIcon /><span className="unseen">{t("test.title")}</span></summary>
      {onDone && (
        <fieldset className="gains">
          <legend>{t("test.group.gains")}</legend>
          {GAINS.map(([gain, amounts]) => (
            <div key={gain}>
              <span>{t(`test.gain.${gain}`)}</span>
              {amounts.map((amount) => {
                const label = `${shown(amount)} ${t(`test.gain.${gain}`)}`;
                return (
                  <button key={amount} type="button" className="button plain" aria-label={label} aria-disabled={sending}
                    onClick={() => void use(label, "/api/test/gain", { gain, amount })}>
                    {shown(amount)}
                  </button>
                );
              })}
            </div>
          ))}
        </fieldset>
      )}
      {onDone && (Object.keys(GROUPS) as (keyof typeof GROUPS)[]).map((group) => (
        <fieldset key={group}>
          <legend>{t(`test.group.${group}`)}</legend>
          <div className="actions">
            {GROUPS[group].map((action) => (
              <button key={action} type="button" className="button plain" aria-disabled={sending} onClick={() => void use(t(`test.${action}`), "/api/test", { action })}>
                {t(`test.${action}`)}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="actions">
        <button type="button" className="button plain" aria-disabled={sending} onClick={() => void openMail()}>{t("test.mail")}</button>
      </div>
      <p role="status">{done && t("test.done", { action: done })}</p>
      {failure && <p className="failure" role="alert">{t(failure)}</p>}
    </details>
  );
}
