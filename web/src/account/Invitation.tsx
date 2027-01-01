import { useState } from "react";
import { useLocale } from "../i18n/useLocale.tsx";
import { Link } from "../navigation.tsx";

const STORAGE_KEY = "stadium:invited";

// Session storage lasts as long as the tab, and throws when the browser blocks it.
function wasDismissed(): boolean {
  try {
    return sessionStorage.getItem(STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

/** Tells guests, once per visit, that their player only lives in this browser. */
export function Invitation() {
  const { t } = useLocale();
  const [dismissed, dismiss] = useState(wasDismissed);
  if (dismissed) return null;

  const later = () => {
    dismiss(true);
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Nothing to do, see wasDismissed.
    }
  };
  return (
    <aside className="invitation">
      <p>{t("invite.text")}</p>
      <Link className="button" href="/sign-up">{t("invite.accept")}</Link>
      <button type="button" className="quiet" onClick={later}>{t("invite.later")}</button>
    </aside>
  );
}
