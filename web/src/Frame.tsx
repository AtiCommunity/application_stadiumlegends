/** What stays around every screen: tools and purse at the top, energy and round buttons at the bottom. */
import type { ReactNode } from "react";
import type { Player } from "../../server/src/api.ts";
import { SETTINGS } from "../../server/src/game/settings.ts";
import { useNewMatch } from "./news.ts";
import { Portrait } from "./character/Character.tsx";
import { LOCALES, type Locale, type MessageKey } from "./i18n/index.ts";
import { Help } from "./Help.tsx";
import { useLocale } from "./i18n/useLocale.tsx";
import { BackIcon, CoinIcon, CupIcon, GiftIcon, JobsIcon, LetterIcon, PhysioIcon, ShopIcon, SnacksIcon, StadiumIcon, StarIcon, TrainingIcon, WrenchIcon } from "./icons.tsx";
import { Crest } from "./matches/Crest.tsx";
import { shirtOn } from "./matches/shirts.ts";
import { goBack, Link, navigate, usePath } from "./navigation.tsx";
import { useTimeLeft } from "./progress/Countdown.tsx";
import { gainsAt } from "./progress/gains.ts";
import { useProgress } from "./progress/useProgress.tsx";
import { leaguePath } from "./rankings/league.ts";
import { useSmall } from "./usePhone.ts";
import { useSwipe } from "./useSwipe.ts";

export function LanguageSwitch() {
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

function Purse() {
  const { t, locale } = useLocale();
  const { known } = useProgress();
  if (typeof known !== "object") return null;
  const number = new Intl.NumberFormat(locale);
  const { coins, stars } = known.progress;
  return (
    <Help name={t("help.purse.name")} className="in-purse" text={<><p><CoinIcon /> {t("help.coins")}</p><p><StarIcon /> {t("help.stars")}</p></>}>
      <dl className="purse">
        <div data-gain="coins"><dt><CoinIcon /><span className="unseen">{t("status.coins")}</span></dt><dd>{number.format(coins)}</dd></div>
        <div data-gain="stars"><dt><StarIcon /><span className="unseen">{t("status.stars")}</span></dt><dd>{number.format(stars)}</dd></div>
      </dl>
    </Help>
  );
}

/** What opens above another screen. */
const PARENT: Record<string, string> = { "/look": "/", "/wardrobe": "/" };
const tabOf = (path: string) => (path.startsWith("/match/") ? "/" : /^\/clubs(\/|$)/.test(path) ? "/club" : /^\/(rankings|leagues)\//.test(path) ? "/rankings" : PARENT[path] ?? path);

/** Where the back button leads who came straight to a screen that has none in the bar. Null for the others. */
function parentOf(path: string): string | null {
  if (path === "/settings" || path === "/sign-up" || path === "/gifts") return "/";
  if (/^\/(players|characters)\//.test(path)) return "/rankings";
  return /^\/(match|clubs)(\/|$)/.test(path) ? tabOf(path) : null;
}

/** To the wheel of the day. It gives its place to the back button: three drawings fit beside the name of the game. */
function GiftLink() {
  const { t } = useLocale();
  const { known } = useProgress();
  const ready = typeof known === "object" && known.progress.spin.ready;
  const name = t(ready ? "gifts.waiting" : "gifts.title");
  return <Link className={ready ? "tool news" : "tool"} href="/gifts" aria-label={name} title={name}><GiftIcon /></Link>;
}

/** With a player, the language is in the settings: coins and stars take its place. */
export function Top({ purse = false }: { purse?: boolean }) {
  const { t } = useLocale();
  const path = usePath();
  const parent = parentOf(path);
  return (
    <header className="top">
      {purse && (
        <div className="tools">
          <Link className="tool" href="/settings" aria-label={t("settings.title")} title={t("settings.title")} aria-current={path === "/settings" ? "page" : undefined}>
            <WrenchIcon />
          </Link>
          {parent === null && <GiftLink />}
          {parent !== null && (
            <button type="button" className="tool" aria-label={t("back")} title={t("back")} onClick={() => goBack(parent)}>
              <BackIcon />
            </button>
          )}
        </div>
      )}
      {purse && <img className="brand" src="/logo-small.svg" width="876" height="354" alt={t("app.name")} />}
      {purse ? <Purse /> : <LanguageSwitch />}
    </header>
  );
}

export function Energy() {
  const { t } = useLocale();
  const { known } = useProgress();
  if (typeof known !== "object") return null;
  const { energy } = known.progress;
  return (
    <Help name={t("help.energy.name")} className="energy" text={<p>{t("help.energy")}</p>}>
      <svg viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true">
        <rect width={(100 * energy) / SETTINGS.energyPerDay} height="1" fill="#c79a10" />
      </svg>
      <span data-gain="energy">{t("energy.bar", { energy, all: SETTINGS.energyPerDay })}</span>
    </Help>
  );
}

/** On the button of what the player is doing. For the eyes only: the screen itself has the timer. */
function Left({ end, ahead }: { end: string; ahead: number }) {
  return <span className="left" aria-hidden="true">{useTimeLeft(end, ahead)}</span>;
}

/** On the button of a place where gains wait: a burst when they arrive, and a tick. */
const Ready = () => (
  <>
    <svg className="rays" viewBox="-50 -50 100 100" aria-hidden="true">
      {Array.from({ length: 12 }, (_, index) => <path key={index} d="M-3-26L0-48L3-26Z" fill="#ffcf33" stroke="#fff3b0" transform={`rotate(${index * 30})`} />)}
    </svg>
    <svg className="tick" viewBox="-12 -12 24 24" aria-hidden="true">
      <circle r="11" fill="#2e9e4f" stroke="#fff" strokeWidth="2" /><path d="M-5 0L-1.5 4L5-4" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </>
);

/** Moves between the player's screens: at the bottom of a phone, under the thumb. */
export function Tabs({ player }: { player: Player }) {
  const { t } = useLocale();
  const path = usePath();
  const { known } = useProgress();
  const progress = typeof known === "object" ? known.progress : null;
  const played = useNewMatch(progress?.match ?? null, path);
  const activity = typeof known === "object" ? known.progress.activity : null;
  const doing = activity && (activity.kind === "job" ? "/jobs" : "/training");
  const unread = progress?.news.letters ?? 0;
  /** Where something happened that the player has not seen. */
  const called = new Set([
    played && "/",
    (progress?.news.chat || progress?.news.requests) && "/club",
    unread > 0 && "/mail",
  ]);
  const ready = new Set(progress && gainsAt(progress));
  const tabs: [href: string, name: MessageKey, icon: ReactNode][] = [
    ["/", "tab.home", <Portrait look={player.look} shirt={shirtOn(player)} />],
<<<<<<< HEAD
    ["/snacks", "snacks.title", <SnacksIcon />],
    ["/shop", "shop.title", <ShopIcon />],
    ["/club", "tab.club", player.club ? <Crest design={player.club.crest} /> : <StadiumIcon />],
    ["/mail", "letters.title", <LetterIcon />],
    ["/training", "tab.training", <TrainingIcon />],
    ["/jobs", "tab.jobs", <JobsIcon />],
    ["/physio", "physio.title", <PhysioIcon />],
    [player.club?.league ? leaguePath(player.club.league) : "/rankings", "rankings.title", <CupIcon />],
=======
    ["/club", "tab.club", <Crest design={player.club.crest} />],
    ["/training", "tab.training", <TrainingIcon />],
    ["/jobs", "tab.jobs", <JobsIcon />],
    ["/physio", "physio.title", <PhysioIcon />],
    ["/shop", "shop.title", <ShopIcon />],
    ["/snacks", "snacks.title", <SnacksIcon />],
    [player.club.league ? leaguePath(player.club.league) : "/rankings", "rankings.title", <CupIcon />],
    ["/mail", "letters.title", <LetterIcon />],
>>>>>>> origin/main
  ];
  const small = useSmall();
  const { row, sight, slide } = useSwipe<HTMLDivElement>(tabOf(path));
  /** What happens behind an edge shows on that edge. The links say it all to a screen reader. */
  const edge = (way: 1 | -1) => {
    const beyond = tabs.slice(...(way === 1 ? [sight.last + 1] : [0, sight.first]));
    if (beyond.length === 0) return null;
    /** Its own drawing then shines there, and leads to it. */
    const over = beyond.find(([href]) => ready.has(href));
    return (
      <button
        type="button" tabIndex={-1} aria-hidden="true" onClick={() => (over ? navigate(over[0]) : slide(way))}
        className={`edge ${way === 1 ? "after" : "before"}${!over && beyond.some(([href]) => called.has(href)) ? " news" : ""}`}
      >
        {over ? <span className="ready">{over[2]}<Ready /></span> : <i />}
        {activity && !activity.gains && typeof known === "object" && beyond.some(([href]) => href === doing) && <Left end={activity.endsAt} ahead={known.ahead} />}
      </button>
    );
  };
  return (
    <nav className="tabs" aria-label={t("tab.label")}>
      <div ref={row} className="swiped">
        {tabs.map(([href, name, icon]) => {
          const current = tabOf(path) === tabOf(href);
          return (
            <Link
              key={href} href={href} title={t(name)} aria-current={current ? "page" : undefined}
              data-gain={href === "/" ? "player" : undefined}
              aria-label={ready.has(href) ? t("tab.gains", { screen: t(name) }) : !called.has(href) ? t(name) : href === "/mail" ? t("letters.waiting", { count: unread }) : t("tab.news", { screen: t(name) })} className={ready.has(href) ? "ready" : called.has(href) ? "news" : undefined}
            >
              {icon}
              {href === "/mail" && unread > 0 && <span className="count" aria-hidden="true">{unread}</span>}
              {ready.has(href) && <Ready />}
              {activity && !activity.gains && doing === href && typeof known === "object" && <Left end={activity.endsAt} ahead={known.ahead} />}
              {(current || small) && <span className={current ? "here" : "name"} aria-hidden="true">{t(name)}</span>}
            </Link>
          );
        })}
      </div>
      {small && edge(-1)}
      {small && edge(1)}
    </nav>
  );
}
