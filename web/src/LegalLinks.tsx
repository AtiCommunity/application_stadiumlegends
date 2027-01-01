import { useLocale } from "./i18n/useLocale.tsx";
import { Link } from "./navigation.tsx";

/** Wherever someone gives something about themselves. */
export function LegalLinks() {
  const { t } = useLocale();
  return (
    <p className="legal-links">
      <Link href="/legal">{t("legal.title")}</Link>
      <Link href="/privacy">{t("privacy.title")}</Link>
    </p>
  );
}
