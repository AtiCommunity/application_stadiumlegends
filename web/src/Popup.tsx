/** A window above the screen, which waits behind: closing it gives the screen back as it was. */
import { useEffect, useId, useRef, type ReactNode } from "react";
import { useLocale } from "./i18n/useLocale.tsx";

/** `small`: only as high as what it says. */
export function Popup({ title, small = false, onClose, children }: { title: string; small?: boolean; onClose(): void; children: ReactNode }) {
  const { t } = useLocale();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current!.open) dialog.current!.showModal();
  }, []);
  // The browser closes it with the Escape key, or with the back button of a phone; outside of it, a press does.
  return (
    <dialog ref={dialog} className={small ? "popup small" : "popup"} aria-labelledby={id} onClose={onClose} onClick={(event) => event.target === event.currentTarget && dialog.current!.close()}>
      <div className={small ? "popup-content" : "popup-content closet"}>
        <header>
          <h2 id={id}>{title}</h2>
          <button type="button" className="button plain" onClick={() => dialog.current!.close()}>{small ? t("popup.close") : `← ${t("back")}`}</button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
