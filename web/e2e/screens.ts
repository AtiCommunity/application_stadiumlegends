/** Every screen with its answers, for the tests that go through all of them. */
import { expect, type Page } from "@playwright/test";
import type { Character, Chat, Letters, Profile } from "../../server/src/api.ts";
import { ITEMS } from "../../server/src/content/items.ts";
import { card, joined, SQUIRRELS, visited } from "../test/helpers/clubs.ts";
import { OVER } from "../test/helpers/match.ts";
import { PROGRESS, RECORD, SHOP } from "../test/helpers/progress.ts";
import { CLUB_RANKING, LEAGUE, PLAYERS } from "../test/helpers/rankings.ts";
import { serveProgress } from "./progress.ts";

export const VISITOR = ["/", "/login", "/forgot", "/reset", "/confirm", "/legal", "/privacy", "/nowhere"];
export const PLAYER = [
  "/", "/training", "/jobs", "/shop", "/snacks", "/physio", "/wardrobe", "/look", "/sign-up", "/settings", "/hired", "/mail", "/gifts",
  "/club", "/clubs", "/clubs/50", "/clubs/new", "/match/7", "/rankings", "/rankings/season", "/rankings/nation", "/rankings/clubs", "/leagues/2/1", "/players/Ada", "/characters/8/2",
];

/** Those that scroll on a phone: a scene, then what it is about. */
export const PAGED = ["/", "/players/Ada", "/characters/8/2", "/shop", "/snacks", "/training", "/jobs", "/physio"];

const look = { skin: 0, head: 0, eyes: 0, nose: 0, mouth: 0, ears: 0, hair: 0, hairColor: 0, facialHair: 0 };
const outfit = { head: "horned-helmet", boots: "jet-boots" };
const own = { ...SQUIRRELS, id: 1 };
const player = { nickname: "Zoé", position: "forward", look, nationality: "FR", number: 9, passingStyle: "mixed", tacklingStyle: "normal", outfit, club: own };
const ada: Profile = {
  nickname: "Ada", words: "Born on the bench, raised by goats, and still looking for the other boot since last season.", position: "defender", look, nationality: "FR", number: 9, passingStyle: "mixed", tacklingStyle: "normal", outfit, skills: PROGRESS.skills, club: SQUIRRELS, talent: 1234, rank: 57, level: 4, record: RECORD,
  trophies: [{ season: 3, kind: "podium", rank: 2, club: null }, { season: 1, kind: "promoted", rank: null, club: card("nap") }],
};
const invented: Character = {
  nickname: "Camille Catastrophe", position: "defender", look, nationality: "GB", number: 3, passingStyle: "mixed", tacklingStyle: "normal", outfit: {}, skills: PROGRESS.skills, club: card("nap", 8), talent: 1234, rank: 57,
  season: { played: 105, won: 100, drawn: 2, lost: 3, scored: 210, conceded: 140 },
};
const president = joined(own, "president");
/** More than a window holds, with the widest nickname and a word that nothing cuts. */
const CHAT: Chat["messages"] = Array.from({ length: 12 }, (_, n) => ({
  id: n + 1, at: "2027-01-04T12:00:00.000Z", nickname: n % 3 === 1 ? "Zoé" : "W".repeat(20), yours: n % 3 === 1, removable: true,
  text: n === 11 ? "W".repeat(200) : n % 2 ? "C'est la chèvre." : "Qui a encore pris mes crampons ? Ils étaient sous le banc, à côté du fromage.",
}));

/** A full box, whose names and subjects are as long as they can be. */
export const LETTERS: Letters = {
  letters: Array.from({ length: 100 }, (_, index) => ({ id: index + 1, at: "2027-01-03T12:00:00.000Z", from: "W".repeat(20), subject: "W".repeat(40), text: "W".repeat(500), read: index > 2 })),
  blocked: ["W".repeat(20)],
};

export async function serveAll(page: Page, known: boolean, testMode = false) {
  await page.route("**/api/me", (route) => route.fulfill({ json: known ? { player, account: "permanent", email: "zoe@example.org", testMode } : { player: null, account: "none" } }));
  await serveProgress(page, { coins: 5000, combo: { count: 5, nextPercent: 50 } });
  const answers: [address: RegExp, body: object][] = [
    [/\/api\/shop$/, { ...SHOP, drinks: ["triple-coffee", "golden-smoothie", "tornado-shake"].map((id) => ({ id, until: "2027-01-05T12:00:00.000Z" })), owned: Object.keys(ITEMS).map((item) => ({ item, worn: Object.values(outfit).includes(item) })) }],
    [/\/api\/clubs(\?.*)?$/, { clubs: [SQUIRRELS], gameRun: [card("nap", 7), card("mud", 8)] }],
    [/\/api\/clubs\/1$/, { ...president, inside: { ...president.inside!, requests: [{ id: 90, nickname: "Bo", position: "goalkeeper", talent: 99 }] } }],
    [/\/api\/clubs\/1\/messages$/, { messages: CHAT }],
    [/\/api\/clubs\/50$/, visited(SQUIRRELS, { words: "We seldom run, we sometimes win, but the snack bar is always full. Looking for a goalkeeper with their own gloves." })],
    [/\/api\/letters(\/\d+\/read)?$/, LETTERS],
    [/\/api\/matches\/7$/, OVER],
    [/\/api\/rankings\/players\?/, PLAYERS],
    [/\/api\/rankings\/nation/, { ...PLAYERS, nation: { country: "FR", countries: [{ code: "FR", players: 120 }] } }],
    [/\/api\/rankings\/clubs/, CLUB_RANKING],
    [/\/api\/leagues\/2\/1$/, LEAGUE],
    [/\/api\/players\/Ada$/, ada],
    [/\/api\/characters\/8\/2$/, invented],
  ];
  for (const [address, json] of answers) await page.route(address, (route) => route.fulfill({ json }));
}

export async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByRole("heading").first()).toBeVisible();
  await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
}

/** The same player, who has left every club. */
export async function serveAlone(page: Page) {
  await serveAll(page, true);
  await page.route("**/api/me", (route) => route.fulfill({ json: { player: { ...player, club: null, number: null }, account: "permanent", email: "zoe@example.org" } }));
  await serveProgress(page, { nextMatch: null, league: null });
}
