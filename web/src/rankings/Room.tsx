/** The trophy room: every ranking hangs there on one wooden board, as in the original game. */
import type { ReactNode } from "react";
import type { Player } from "../../../server/src/api.ts";
import { INK, Ink, Shape } from "../character/ink.tsx";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Link } from "../navigation.tsx";
import { useSwipe } from "../useSwipe.ts";
import { leaguePath } from "./league.ts";

export type BoardName = "league" | "players" | "season" | "nation" | "clubs";

const BOARDS: [name: BoardName, href: string, text: MessageKey][] = [
  ["players", "/rankings", "rankings.players"], ["season", "/rankings/season", "rankings.season"],
  ["nation", "/rankings/nation", "rankings.nation"], ["clubs", "/rankings/clubs", "rankings.clubs"],
];

const HANDLES = "M-52 -150Q-112 -160 -98 -104Q-86 -66 -40 -70M52 -150Q112 -160 98 -104Q86 -66 40 -70";

/** A cup too big for the shelf. */
const Cup = ({ x, y, scale, fill, shine }: { x: number; y: number; scale: number; fill: string; shine: string }) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path d={HANDLES} fill="none" stroke={INK} strokeWidth="26" />
    <path d={HANDLES} fill="none" stroke={fill} strokeWidth="13" />
    <Shape d="M-46 0H46V-22H24V-50Q68 -74 66 -176H-66Q-68 -74 -24 -50V-22H-46Z" fill={fill} shade="M18 -180H72V6H22Q44 -90 18 -180Z" light="M-52 -164H-38Q-40 -106 -24 -78Q-50 -102 -52 -164Z" />
    <path d="M-10 -128L0 -150L10 -128L32 -126L16 -110L20 -88L0 -98L-20 -88L-16 -110L-32 -126Z" fill={shine} stroke={INK} strokeWidth="4" />
    <Shape d="M-64 26V0H64V26Z" fill="#6b4320" width={5} />
  </g>
);

/** Wallpaper, a shelf, what was won on it, and what nobody dares to throw away. */
function Trophies() {
  return (
    <svg className="scenery" viewBox="0 0 1000 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="1000" height="560" fill="#2c7a78" />
      {Array.from({ length: 13 }, (_, stripe) => <path key={stripe} d={`M${stripe * 80} 0H${stripe * 80 + 38}V430H${stripe * 80}Z`} fill="#348c86" />)}
      <path d="M0 430H1000V560H0Z" fill="#8a5a30" />
      <path d="M0 430H1000M0 474H1000M0 520H1000M150 430V474M820 430V474M90 474V520M900 474V520" stroke={INK} strokeWidth="4" />
      <Shape d="M28 92H158V176H28Z" fill="#fff6dc" width={5} />
      <Ink strokes={[[44, 112, 92, 108, 142, 112], [44, 130, 92, 126, 142, 130], [44, 148, 80, 144, 104, 148]]} width={4} />
      <circle cx="132" cy="156" r="13" fill="#e8413a" stroke={INK} strokeWidth="4" />
      <Shape d="M842 76H972L907 190Z" fill="#e8413a" shade="M907 72H980L907 196Z" width={5} />
      <Cup x={88} y={470} scale={1.45} fill="#ffcf33" shine="#fff1a8" />
      <Cup x={914} y={486} scale={1.25} fill="#cdd7e4" shine="#ffffff" />
      <g transform="translate(908 250)">
        <Shape d="M-40 0H40V-16H-40Z" fill="#6b4320" width={4} />
        <circle cy="-46" r="31" fill="#fff" stroke={INK} strokeWidth="5" />
        <path d="M0 -62L15 -51L9 -34H-9L-15 -51ZM-30 -52L-15 -51M30 -52L15 -51M-9 -34L-17 -20M9 -34L17 -20M0 -62V-77" fill={INK} stroke={INK} strokeWidth="3" />
      </g>
    </svg>
  );
}

/** `title` and what is written under it, the other boards, then the board itself. */
export function Room({ title, text, current, player, children }: { title: string; text: string; current: BoardName; player: Player; children: ReactNode }) {
  const { t } = useLocale();
  const league = player.club?.league;
  const { row } = useSwipe<HTMLElement>(current);
  const boards = league ? [["league", leaguePath(league), "home.league"] as const, ...BOARDS] : BOARDS;
  return (
    <main className="clubs rankings" data-board={current}>
      <div className="intro">
        <h1>{title}</h1>
        <p className="tagline">{text}</p>
      </div>
      <nav ref={row} className="folders" aria-label={t("rankings.title")}>
        {boards.map(([name, href, label]) => <Link key={name} href={href} aria-current={name === current ? "page" : undefined}>{t(label)}</Link>)}
      </nav>
      <div className="room">
        <Trophies />
        <div className="board">{children}</div>
      </div>
    </main>
  );
}
