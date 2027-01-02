import { useEffect, useId, useRef, useState } from "react";
import type { NewReport, ReportReason } from "../../../server/src/api.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Refusal } from "../Refusal.tsx";
import { call } from "../session/api.ts";
import { useSend } from "../useSend.ts";

const REASONS: ReportReason[] = ["offensive", "real", "pretends"];

type Target = { kind: "player"; name: string } | { kind: "club"; id: number };

/** Tells whoever runs the server about a name. The one reported never knows. */
export function Report({ target }: { target: Target }) {
  const { t } = useLocale();
  const { send, sending, failure } = useSend();
  const [step, setStep] = useState<"closed" | "asking" | "sent">("closed");
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (step !== "closed") box.current?.focus();
  }, [step]);

  const report = async (reason: ReportReason) => {
    if (await send(() => call("POST", "/api/reports", { ...target, reason } satisfies NewReport))) setStep("sent");
  };

  if (step === "closed") return <button type="button" className="quiet" onClick={() => setStep("asking")}>{t(`report.${target.kind}`)}</button>;
  if (step === "sent") return <div ref={box} role="status" tabIndex={-1} className="report">{t("report.thanks")}</div>;
  return (
    <div ref={box} role="group" aria-labelledby={id} tabIndex={-1} className="panel confirmation report">
      <h2 id={id}>{t("report.title")}</h2>
      {REASONS.map((reason) => (
        <button key={reason} type="button" className="button plain" aria-disabled={sending} onClick={() => void report(reason)}>{t(`report.${reason}`)}</button>
      ))}
      <button type="button" className="quiet" onClick={() => setStep("closed")}>{t("confirmation.cancel")}</button>
      <Refusal failure={failure} />
    </div>
  );
}
