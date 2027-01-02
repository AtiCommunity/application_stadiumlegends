import type pg from "pg";
import type { Club, ClubCard, Me, Player } from "../../src/api.ts";
import { player, type startGame } from "./game.ts";

export type Game = Awaited<ReturnType<typeof startGame>>;
export type Browser = ReturnType<Game["browser"]>;

export const CREST = { shape: 2, colours: 5, symbol: "goat" };

/** For a player who has a club. */
export const me = async (browser: Browser) => (await browser.send("GET", "/api/me")).json<Me>().player as Player & { club: ClubCard };
export const clubOf = async (browser: Browser) => (await browser.send("GET", `/api/clubs/${(await me(browser)).club.id}`)).json<Club>();
export const code = (response: { statusCode: number; json(): { error?: string } }) => [response.statusCode, response.json().error ?? null];

/** A player whose account is permanent. Each comes from their own address. */
export async function member(game: Game, pool: pg.Pool, nickname: string): Promise<Browser> {
  const browser = await guest(game, nickname);
  await pool.query(
    `UPDATE accounts SET email = 'p' || id || '@mail.example', password_hash = 'none'
     WHERE id = (SELECT account_id FROM players WHERE nickname = $1)`, [nickname]);
  return browser;
}

let visitors = 0;
export async function guest(game: Game, nickname: string): Promise<Browser> {
  visitors++;
  const browser = game.browser(`198.51.${100 + Math.floor(visitors / 250)}.${visitors % 250 + 1}`);
  const response = await browser.send("POST", "/api/player", player(nickname));
  if (response.statusCode !== 201) throw new Error(`${nickname}: ${response.body}`);
  return browser;
}

export const found = (browser: Browser, name: string, open = true) => browser.send("POST", "/api/clubs", { name, crest: CREST, open });
export const join = (browser: Browser, id: number) => browser.send("POST", `/api/clubs/${id}/join`);
export const leave = (browser: Browser) => browser.send("POST", "/api/club/leave");

/** Players added straight into the database, as members of a club. */
export async function crowd(pool: pg.Pool, clubId: number, size: number): Promise<void> {
  for (let index = 0; index < size; index++) {
    await pool.query(
      `WITH account AS (INSERT INTO accounts (created_at, last_seen_at) VALUES ('2027-01-04', '2027-01-04') RETURNING id),
         player AS (INSERT INTO players (account_id, nickname, nickname_key, position, look, created_at, talent_points, coins, energy, energy_day, shooting, passing, tackling, reflexes, stamina)
           SELECT id, 'Fan ' || id, 'fan' || id, 'defender', '{}', '2027-01-04', 1000, 0, 100, '2027-01-04', 10, 10, 10, 10, 10 FROM account RETURNING account_id)
       INSERT INTO club_members (account_id, club_id, role, hired, joined_at) SELECT account_id, $1, 'member', false, '2027-01-04' FROM player`, [clubId]);
  }
}

/** Coins that the ledger knows about. */
export async function give(pool: pg.Pool, nickname: string, coins: number): Promise<void> {
  await pool.query(
    `WITH rich AS (UPDATE players SET coins = coins + $2 WHERE nickname = $1 RETURNING account_id)
     INSERT INTO ledger (account_id, currency, amount, reason, created_at) SELECT account_id, 'coins', $2, 'test', now() FROM rich`, [nickname, coins]);
}
