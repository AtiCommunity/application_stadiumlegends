import { useEffect } from "react";
import { useLocale } from "../i18n/useLocale.tsx";

export function NotFound() {
  const { t } = useLocale();
  useEffect(() => {
    document.title = t("app.title", { page: t("notFound.title") });
  }, [t]);
  return (
    <main className="page">
      <h1>{t("notFound.title")}</h1>
      <a className="button" href="/">{t("notFound.home")}</a>
    </main>
  );
}
