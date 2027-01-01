import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { pickLocale, translate, type Locale, type MessageKey, type Params } from "./index.ts";

const STORAGE_KEY = "stadium:locale";

interface LocaleValue {
  locale: Locale;
  setLocale(locale: Locale): void;
  t(key: MessageKey, params?: Params): string;
}

const LocaleContext = createContext<LocaleValue | null>(null);

// Local storage throws when the browser blocks it: the choice then lasts until the page closes.
function readSaved(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function save(locale: Locale): void {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Nothing to do, see readSaved.
  }
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, choose] = useState(() => pickLocale(readSaved(), navigator.languages));

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo<LocaleValue>(() => ({
    locale,
    setLocale: (next) => {
      save(next);
      choose(next);
    },
    t: (key, params) => translate(locale, key, params),
  }), [locale]);

  return <LocaleContext value={value}>{children}</LocaleContext>;
}

export function useLocale(): LocaleValue {
  const value = useContext(LocaleContext);
  if (!value) throw new Error("useLocale needs a LocaleProvider");
  return value;
}
