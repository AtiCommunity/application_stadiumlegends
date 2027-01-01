import { useEffect } from "react";
import { useLocale } from "./i18n/useLocale.tsx";

/** Sets the title of the tab. Without a page name, the game's name alone. */
export function useTitle(page?: string): void {
  const { t } = useLocale();
  useEffect(() => {
    document.title = page ? t("app.title", { page }) : t("app.name");
  }, [t, page]);
}
