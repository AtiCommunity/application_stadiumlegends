import { useEffect, useId, useRef, type ReactNode } from "react";
import { useLocale } from "../i18n/useLocale.tsx";
import { readFields } from "./Form.tsx";

interface ConfirmationProps {
  title: string;
  confirm: string;
  sending: boolean;
  onConfirm(fields: { password: string }): void;
  onCancel(): void;
  children: ReactNode;
}

/** Asks once more before something that cannot be undone. Takes the focus, and gives it back when it closes. */
export function Confirmation({ title, confirm, sending, onConfirm, onCancel, children }: ConfirmationProps) {
  const { t } = useLocale();
  const id = useId();
  const box = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const before = document.activeElement;
    box.current?.focus();
    return () => {
      if (before instanceof HTMLElement) before.focus();
    };
  }, []);

  return (
    <form
      ref={box}
      className="panel confirmation"
      role="group"
      aria-labelledby={id}
      tabIndex={-1}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onConfirm(readFields(event.currentTarget));
      }}
    >
      <h2 id={id}>{title}</h2>
      {children}
      <button type="submit" className="button" aria-disabled={sending}>{confirm}</button>
      <button type="button" className="quiet" onClick={onCancel}>{t("confirmation.cancel")}</button>
    </form>
  );
}
