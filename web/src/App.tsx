import { useState, type ComponentType, type ReactNode } from "react";
import { Company } from "./account/Company.tsx";
import { Backdrop } from "./Backdrop.tsx";
import { LocaleProvider } from "./i18n/useLocale.tsx";
import { Energy, Tabs, Top } from "./Frame.tsx";
import { usePath } from "./navigation.tsx";
import { ProgressProvider } from "./progress/useProgress.tsx";
import { PlayerProvider, usePlayer } from "./session/usePlayer.tsx";
import { TestTools } from "./TestTools.tsx";
import { Club } from "./views/Club.tsx";
import { Clubs } from "./views/Clubs.tsx";
import { Confirm } from "./views/Confirm.tsx";
import { Create } from "./views/Create.tsx";
import { Forgot } from "./views/Forgot.tsx";
import { Gifts } from "./views/Gifts.tsx";
import { Hired } from "./views/Hired.tsx";
import { Home } from "./views/Home.tsx";
import { Jobs } from "./views/Jobs.tsx";
import { Legal } from "./views/Legal.tsx";
import { League } from "./views/League.tsx";
import { Login } from "./views/Login.tsx";
import { Mail } from "./views/Mail.tsx";
import { Match } from "./views/Match.tsx";
import { NewClub } from "./views/NewClub.tsx";
import { NoClub } from "./views/NoClub.tsx";
import { NotFound } from "./views/NotFound.tsx";
import { Physio } from "./views/Physio.tsx";
import { GameCharacter, Profile } from "./views/Profile.tsx";
import { Privacy } from "./views/Privacy.tsx";
import { Rankings, type RankingKind } from "./views/Rankings.tsx";
import { Reset } from "./views/Reset.tsx";
import { Settings } from "./views/Settings.tsx";
import { Shop } from "./views/Shop.tsx";
import { SignUp } from "./views/SignUp.tsx";
import { Snacks } from "./views/Snacks.tsx";
import { Suspended } from "./views/Suspended.tsx";
import { Training } from "./views/Training.tsx";
import { Unreachable } from "./views/Unreachable.tsx";

/** Screens that also work without a player. */
const OPEN: Record<string, ComponentType> = { "/login": Login, "/forgot": Forgot, "/reset": Reset, "/confirm": Confirm, "/legal": Legal, "/privacy": Privacy };
/** Short forms, which leave room for a player beside them. */
const COMPANY = ["/login", "/forgot", "/reset", "/confirm"];
const PLAYER_ONLY = ["/", "/training", "/jobs", "/shop", "/snacks", "/physio", "/wardrobe", "/look", "/sign-up", "/settings", "/hired", "/mail", "/gifts", "/club", "/clubs", "/clubs/new"];
/** Where the energy is worth watching. */
const SPENDS_ENERGY = ["/training", "/jobs", "/shop", "/snacks", "/physio"];
/** The address of a match: its number, or the latest one. */
const MATCH = /^\/match\/(latest|\d+)$/;
const CLUB = /^\/clubs\/([1-9]\d{0,14})$/;
const LEAGUE = /^\/leagues\/([1-9]\d{0,5})\/([1-9]\d{0,5})$/;
const PROFILE = /^\/players\/([^/]+)$/;
const CHARACTER = /^\/characters\/([1-9]\d{0,14})\/(\d|10)$/;
const RANKINGS: Record<string, RankingKind> = { "/rankings": "players", "/rankings/season": "season", "/rankings/nation": "nation", "/rankings/clubs": "clubs" };

/** Null for an address that nobody could have written here. */
function nicknameIn(path: string): string | null {
  try {
    const written = PROFILE.exec(path)?.[1];
    return written === undefined ? null : decodeURIComponent(written);
  } catch {
    return null;
  }
}

function Screen() {
  const path = usePath();
  const { me, refresh } = usePlayer();
  const [shortcuts, setShortcuts] = useState(0);
  const Open = Object.hasOwn(OPEN, path) ? OPEN[path] : undefined;
  const matchId = MATCH.exec(path)?.[1];
  const clubId = CLUB.exec(path)?.[1];
  const league = LEAGUE.exec(path);
  const character = CHARACTER.exec(path);
  const nickname = nicknameIn(path);
  const ranking = Object.hasOwn(RANKINGS, path) ? RANKINGS[path] : undefined;
  const alone = (content: ReactNode) => <><Top />{content}</>;
  if (!Open && !matchId && !clubId && !league && !character && !ranking && nickname === null && !PLAYER_ONLY.includes(path)) return alone(<NotFound />);
  if (me === "loading") return alone(<main aria-busy="true" />);
  if (me === "unreachable") return alone(<Unreachable />);
  if (Open) return alone(<>{me.testMode && <TestTools />}{COMPANY.includes(path) && <Company />}<Open /></>);
  const { player } = me;
  if (!player) return alone(<Create />);
  if (me.suspendedUntil) return alone(<Suspended me={me} player={player} until={me.suspendedUntil} />);
  const guest = me.account === "guest";
  const screen = () => {
    if (matchId) return <Match key={matchId} id={matchId} />;
    if (clubId) return <Club key={clubId} id={Number(clubId)} player={player} guest={guest} />;
    if (league) return <League key={path} level={Number(league[1])} division={Number(league[2])} player={player} />;
    if (nickname !== null) return <Profile key={path} nickname={nickname} me={player.nickname} />;
    if (character) return <GameCharacter key={path} club={Number(character[1])} place={Number(character[2])} />;
    if (ranking) return <Rankings kind={ranking} player={player} />;
    switch (path) {
      case "/training": return <Training player={player} />;
      case "/jobs": return <Jobs player={player} />;
      case "/shop": return <Shop player={player} />;
      case "/snacks": return <Snacks player={player} />;
      case "/physio": return <Physio player={player} />;
      case "/wardrobe": return <Home player={player} guest={guest} side="gear" />;
      case "/look": return <Home player={player} guest={guest} side="looks" />;
      case "/sign-up": return <SignUp />;
      case "/hired": return player.club ? <Hired player={player} club={player.club} /> : <NoClub player={player} />;
      case "/club": return player.club ? <Club key={player.club.id} player={player} guest={guest} id={player.club.id} own /> : <NoClub player={player} />;
      case "/gifts": return <Gifts />;
      case "/mail": return <Mail />;
      case "/clubs": return <Clubs />;
      case "/clubs/new": return <NewClub guest={guest} />;
      case "/settings": return <Settings me={me} player={player} />;
      default: return <Home player={player} guest={guest} />;
    }
  };
  // Another player starts from another progress, and a shortcut changes it behind the back of the screen.
  return (
    <>
      {/* Outside the progress, which starts again after each shortcut: the menu stays open. */}
      {me.testMode && <TestTools onDone={() => {
        setShortcuts((count) => count + 1);
        void refresh();
      }} />}
      <ProgressProvider key={`${player.nickname}:${shortcuts}`}>
        <Top purse />
        {screen()}
        {path !== "/hired" && <footer className="bottom">{SPENDS_ENERGY.includes(path) && <Energy />}<Tabs player={player} /></footer>}
      </ProgressProvider>
    </>
  );
}

export function App() {
  return (
    <LocaleProvider>
      <PlayerProvider>
        <Backdrop />
        <Screen />
      </PlayerProvider>
    </LocaleProvider>
  );
}
