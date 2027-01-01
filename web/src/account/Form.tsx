/** The form shared by the account screens. */
import { useState, type ReactNode, type SyntheticEvent } from "react";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";

interface FieldProps {
  failure: MessageKey | null;
}

export function EmailField({ failure, autoComplete }: FieldProps & { autoComplete: "username" | "email" }) {
  const { t } = useLocale();
  return (
    <div className="field">
      <label htmlFor="email">{t("field.email")}</label>
      <input id="email" name="email" type="email" autoComplete={autoComplete} aria-invalid={failure === "error.invalid_email"} />
    </div>
  );
}

export function PasswordField({ failure, kind, label = "field.password" }: FieldProps & { kind: "new" | "current"; label?: MessageKey }) {
  const { t } = useLocale();
  const [shown, show] = useState(false);
  return (
    <div className="field">
      <label htmlFor="password">{t(label)}</label>
      <input
        id="password"
        name="password"
        type={shown ? "text" : "password"}
        autoComplete={`${kind}-password`}
        aria-describedby={kind === "new" ? "password-hint" : undefined}
        aria-invalid={failure === "error.password_length"}
      />
      {kind === "new" && <p className="hint" id="password-hint">{t("field.password.hint")}</p>}
      <label className="check">
        <input type="checkbox" checked={shown} onChange={(event) => show(event.target.checked)} />
        {t("field.password.show")}
      </label>
    </div>
  );
}

interface FormProps {
  button: string;
  sending: boolean;
  failure: MessageKey | null;
  onSubmit(fields: { email: string; password: string }): void;
  onChange?(): void;
  children?: ReactNode;
}

export function AccountForm({ button, sending, failure, onSubmit, onChange, children }: FormProps) {
  const { t } = useLocale();
  const submit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(readFields(event.currentTarget));
  };
  // The server checks the fields: its answers are translated, those of the browser follow another language.
  return (
    <form className="panel" noValidate onSubmit={submit} onChange={onChange}>
      {children}
      {failure && <p className="failure" role="alert">{t(failure)}</p>}
      <button type="submit" className="button big" aria-disabled={sending}>{button}</button>
    </form>
  );
}

export function readFields(form: HTMLFormElement) {
  const data = new FormData(form);
  return { email: String(data.get("email") ?? ""), password: String(data.get("password") ?? "") };
}
