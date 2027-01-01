import { LOCALES, type Locale } from "./i18n/index.ts";
import { LocaleProvider, useLocale } from "./i18n/useLocale.tsx";
import { usePath } from "./navigation.tsx";
import { PlayerProvider, usePlayer } from "./session/usePlayer.tsx";
import { Appearance } from "./views/Appearance.tsx";
import { Create } from "./views/Create.tsx";
import { Home } from "./views/Home.tsx";
import { NotFound } from "./views/NotFound.tsx";
import { Unreachable } from "./views/Unreachable.tsx";

function LanguageSwitch() {
  const { locale, setLocale, t } = useLocale();
  return (
    <fieldset className="languages" aria-label={t("language.label")}>
      {(Object.keys(LOCALES) as Locale[]).map((code) => (
        <button key={code} type="button" lang={code} aria-pressed={code === locale} onClick={() => setLocale(code)}>
          {LOCALES[code]}
        </button>
      ))}
    </fieldset>
  );
}

function Screen() {
  const path = usePath();
  const { me } = usePlayer();
  if (path !== "/" && path !== "/look") return <NotFound />;
  if (me === "loading") return <main aria-busy="true" />;
  if (me === "unreachable") return <Unreachable />;
  if (!me.player) return <Create />;
  return path === "/look" ? <Appearance player={me.player} /> : <Home player={me.player} />;
}

export function App() {
  return (
    <LocaleProvider>
      <PlayerProvider>
        <header className="top">
          <LanguageSwitch />
        </header>
        <Screen />
      </PlayerProvider>
    </LocaleProvider>
  );
}
