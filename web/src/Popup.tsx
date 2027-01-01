/** A window above the screen, which waits behind: closing it gives the screen back as it was. */
import { useEffect, useId, useRef, type ReactNode } from "react";
import { useLocale } from "./i18n/useLocale.tsx";

export function Popup({ title, onClose, children }: { title: string; onClose(): void; children: ReactNode }) {
  const { t } = useLocale();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current!.open) dialog.current!.showModal();
  }, []);
  // The browser closes it with the Escape key, or with the back button of a phone; outside of it, a press does.
  return (
    <dialog ref={dialog} className="popup" aria-labelledby={id} onClose={onClose} onClick={(event) => event.target === event.currentTarget && dialog.current!.close()}>
      <div className="popup-content closet">
        <header>
          <h2 id={id}>{title}</h2>
          <button type="button" className="button plain" onClick={() => dialog.current!.close()}>{t("popup.close")}</button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
