import { LOCALES, type Locale } from "./i18n/index.ts";
import { LocaleProvider, useLocale } from "./i18n/useLocale.tsx";
import { Home } from "./views/Home.tsx";
import { NotFound } from "./views/NotFound.tsx";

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

export function App() {
  return (
    <LocaleProvider>
      <header className="top">
        <LanguageSwitch />
      </header>
      {location.pathname === "/" ? <Home /> : <NotFound />}
    </LocaleProvider>
  );
}
