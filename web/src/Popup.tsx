/** A window above the screen, which waits behind: closing it gives the screen back as it was. */
import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useLocale } from "./i18n/useLocale.tsx";

interface PopupProps {
  title: string;
  /** Only as high as what it says. */
  small?: boolean;
  /** How a large one is laid out. */
  layout?: "closet" | "studio" | "post";
  /** Back to another page of the window, instead of to the screen. */
  onBack?(): void;
  onClose(): void;
  children: ReactNode | ((close: () => void) => ReactNode);
}

export function Popup({ title, small = false, layout = "closet", onBack, onClose, children }: PopupProps) {
  const { t } = useLocale();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current!.open) dialog.current!.showModal();
  }, []);
  const close = () => dialog.current!.close();
  // The browser closes it with the Escape key, or with the back button of a phone; outside of it, a press does.
  // Outside of the screen, whose styles are not meant for it.
  return createPortal(
    <dialog ref={dialog} className={small ? "popup small" : "popup"} aria-labelledby={id} onClose={onClose} onClick={(event) => event.target === event.currentTarget && close()}>
      <div className={small ? "popup-content" : `popup-content ${layout}`}>
        <header>
          <h2 id={id}>{title}</h2>
          <button type="button" className="button plain" onClick={onBack ?? close}>{small ? t("popup.close") : `← ${t("back")}`}</button>
        </header>
        {typeof children === "function" ? children(close) : children}
      </div>
    </dialog>,
    document.body,
  );
}
