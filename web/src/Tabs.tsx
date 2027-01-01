import { useLocale } from "./i18n/useLocale.tsx";
import { Link, usePath } from "./navigation.tsx";

const TABS = [["/", "tab.home"], ["/training", "tab.training"], ["/shop", "shop.title"], ["/wardrobe", "look.title"], ["/club", "tab.club"]] as const;

/** Screens reached from another one of the bar. */
const PARENT: Record<string, string> = { "/look": "/wardrobe" };
const tabOf = (path: string) => (path.startsWith("/match/") ? "/" : /^\/clubs(\/|$)/.test(path) ? "/club" : PARENT[path] ?? path);

/** Moves between the player's screens: at the bottom of a phone, under the thumb. */
export function Tabs() {
  const { t } = useLocale();
  const path = usePath();
  return (
    <nav className="tabs" aria-label={t("tab.label")}>
      {TABS.map(([href, name]) => (
        <Link key={href} href={href} aria-current={tabOf(path) === href ? "page" : undefined}>{t(name)}</Link>
      ))}
    </nav>
  );
}
