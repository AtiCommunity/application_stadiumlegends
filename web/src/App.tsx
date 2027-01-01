import { useState, type ComponentType } from "react";
import { LOCALES, type Locale } from "./i18n/index.ts";
import { LocaleProvider, useLocale } from "./i18n/useLocale.tsx";
import { Link, usePath } from "./navigation.tsx";
import { ProgressProvider } from "./progress/useProgress.tsx";
import { PlayerProvider, usePlayer } from "./session/usePlayer.tsx";
import { Tabs } from "./Tabs.tsx";
import { TestTools } from "./TestTools.tsx";
import { Appearance } from "./views/Appearance.tsx";
import { Club } from "./views/Club.tsx";
import { Clubs } from "./views/Clubs.tsx";
import { Confirm } from "./views/Confirm.tsx";
import { Create } from "./views/Create.tsx";
import { Forgot } from "./views/Forgot.tsx";
import { Hired } from "./views/Hired.tsx";
import { Home } from "./views/Home.tsx";
import { Login } from "./views/Login.tsx";
import { Match } from "./views/Match.tsx";
import { NewClub } from "./views/NewClub.tsx";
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

/** Above every screen: the settings, for those who have a player, and the language. */
function Top() {
  const { t } = useLocale();
  const { me } = usePlayer();
  const path = usePath();
  return (
    <header className="top">
      {typeof me === "object" && me.player && (
        <Link className="quiet" href="/settings" aria-current={path === "/settings" ? "page" : undefined}>{t("settings.title")}</Link>
      )}
      <LanguageSwitch />
    </header>
  );
}

/** Screens that also work without a player. */
const OPEN: Record<string, ComponentType> = { "/login": Login, "/forgot": Forgot, "/reset": Reset, "/confirm": Confirm };
const PLAYER_ONLY = ["/", "/training", "/shop", "/wardrobe", "/look", "/sign-up", "/settings", "/hired", "/club", "/clubs", "/clubs/new"];
/** The address of a match: its number, or the latest one. */
const MATCH = /^\/match\/(latest|\d+)$/;
const CLUB = /^\/clubs\/([1-9]\d{0,14})$/;

function Screen() {
  const path = usePath();
  const { me } = usePlayer();
  const [shortcuts, setShortcuts] = useState(0);
  const Open = Object.hasOwn(OPEN, path) ? OPEN[path] : undefined;
  const matchId = MATCH.exec(path)?.[1];
  const clubId = CLUB.exec(path)?.[1];
  if (!Open && !matchId && !clubId && !PLAYER_ONLY.includes(path)) return <NotFound />;
  if (me === "loading") return <main aria-busy="true" />;
  if (me === "unreachable") return <Unreachable />;
  if (Open) return <Open />;
  const { player } = me;
  if (!player) return <Create />;
  const guest = me.account === "guest";
  const screen = () => {
    if (matchId) return <Match key={matchId} id={matchId} />;
    if (clubId) return <Club key={clubId} id={Number(clubId)} player={player} guest={guest} />;
    switch (path) {
      case "/training": return <Training player={player} />;
      case "/shop": return <Shop player={player} />;
      case "/wardrobe": return <Wardrobe player={player} />;
      case "/look": return <Appearance player={player} />;
      case "/sign-up": return <SignUp />;
      case "/hired": return <Hired player={player} />;
      case "/club": return <Club key={player.club.id} player={player} guest={guest} />;
      case "/clubs": return <Clubs />;
      case "/clubs/new": return <NewClub guest={guest} />;
      case "/settings": return <Settings me={me} player={player} />;
      default: return <Home player={player} guest={guest} />;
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
        <Top />
        <Screen />
      </PlayerProvider>
    </LocaleProvider>
  );
}
