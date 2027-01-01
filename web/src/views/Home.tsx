import { useEffect } from "react";
import { useLocale } from "../i18n/useLocale.tsx";

export function Home() {
  const { t } = useLocale();
  useEffect(() => {
    document.title = t("app.name");
  }, [t]);
  return (
    <main className="page">
      <h1>{t("app.name")}</h1>
      <p className="tagline">{t("home.tagline")}</p>
    </main>
  );
}
