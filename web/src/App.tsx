import { useState, type ComponentType } from "react";
import { LOCALES, type Locale } from "./i18n/index.ts";
import { LocaleProvider, useLocale } from "./i18n/useLocale.tsx";
import { usePath } from "./navigation.tsx";
import { ProgressProvider } from "./progress/useProgress.tsx";
import { PlayerProvider, usePlayer } from "./session/usePlayer.tsx";
import { Tabs } from "./Tabs.tsx";
import { TestTools } from "./TestTools.tsx";
import { Appearance } from "./views/Appearance.tsx";
import { Confirm } from "./views/Confirm.tsx";
import { Create } from "./views/Create.tsx";
import { Forgot } from "./views/Forgot.tsx";
import { Hired } from "./views/Hired.tsx";
import { Home } from "./views/Home.tsx";
import { Login } from "./views/Login.tsx";
import { Match } from "./views/Match.tsx";
import { NotFound } from "./views/NotFound.tsx";
import { Reset } from "./views/Reset.tsx";
import { Settings } from "./views/Settings.tsx";
import { Shop } from "./views/Shop.tsx";
import { SignUp } from "./views/SignUp.tsx";
import { Training } from "./views/Training.tsx";
import { Unreachable } from "./views/Unreachable.tsx";
import { Wardrobe } from "./views/Wardrobe.tsx";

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

/** Screens that also work without a player. */
const OPEN: Record<string, ComponentType> = { "/login": Login, "/forgot": Forgot, "/reset": Reset, "/confirm": Confirm };
const PLAYER_ONLY = ["/", "/training", "/shop", "/wardrobe", "/look", "/sign-up", "/settings", "/hired"];
/** The address of a match: its number, or the latest one. */
const MATCH = /^\/match\/(latest|\d+)$/;

function Screen() {
  const path = usePath();
  const { me } = usePlayer();
  const [shortcuts, setShortcuts] = useState(0);
  const Open = Object.hasOwn(OPEN, path) ? OPEN[path] : undefined;
  const matchId = MATCH.exec(path)?.[1];
  if (!Open && !matchId && !PLAYER_ONLY.includes(path)) return <NotFound />;
  if (me === "loading") return <main aria-busy="true" />;
  if (me === "unreachable") return <Unreachable />;
  if (Open) return <Open />;
  const { player } = me;
  if (!player) return <Create />;
  const screen = () => {
    if (matchId) return <Match key={matchId} id={matchId} />;
    switch (path) {
      case "/training": return <Training player={player} />;
      case "/shop": return <Shop player={player} />;
      case "/wardrobe": return <Wardrobe player={player} />;
      case "/look": return <Appearance player={player} />;
      case "/sign-up": return <SignUp />;
      case "/hired": return <Hired player={player} />;
      case "/settings": return <Settings me={me} player={player} />;
      default: return <Home player={player} guest={me.account === "guest"} />;
    }
  };
  // Another player starts from another progress, and a shortcut changes it behind the back of the screen.
  return (
    <>
      {me.testMode && <TestTools onDone={() => setShortcuts((count) => count + 1)} />}
      <ProgressProvider key={`${player.nickname}:${shortcuts}`}>
        {screen()}
        {path !== "/hired" && <Tabs />}
      </ProgressProvider>
    </>
  );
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
