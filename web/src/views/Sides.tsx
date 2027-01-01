import { useLocale } from "../i18n/useLocale.tsx";
import { Link, usePath } from "../navigation.tsx";

/** The two sides of the dressing room. */
export function Sides() {
  const { t } = useLocale();
  const path = usePath();
  return (
    <nav className="sides" aria-label={t("look.title")}>
      {([["/wardrobe", "wardrobe.gear"], ["/look", "wardrobe.looks"]] as const).map(([href, name]) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{t(name)}</Link>
      ))}
    </nav>
  );
}
