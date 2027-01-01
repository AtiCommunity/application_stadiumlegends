import { useLocale } from "../i18n/useLocale.tsx";
import { Link } from "../navigation.tsx";
import { useTitle } from "../useTitle.ts";

export function NotFound() {
  const { t } = useLocale();
  useTitle(t("notFound.title"));
  return (
    <main className="page">
      <h1>{t("notFound.title")}</h1>
      <Link className="button" href="/">{t("notFound.home")}</Link>
    </main>
  );
}
