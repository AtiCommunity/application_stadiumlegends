import { useLocale } from "./i18n/useLocale.tsx";
import { Link, usePath } from "./navigation.tsx";

const TABS = [["/", "tab.home"], ["/training", "tab.training"], ["/look", "look.title"], ["/settings", "settings.title"]] as const;

/** Moves between the player's screens: at the bottom of a phone, under the thumb. */
export function Tabs() {
  const { t } = useLocale();
  const path = usePath();
  return (
    <nav className="tabs" aria-label={t("tab.label")}>
      {TABS.map(([href, name]) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{t(name)}</Link>
      ))}
    </nav>
  );
}
