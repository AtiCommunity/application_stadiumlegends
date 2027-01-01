import type pg from "pg";
import type { Club, Me } from "../../src/api.ts";
import { player, type startGame } from "./game.ts";

export type Game = Awaited<ReturnType<typeof startGame>>;
export type Browser = ReturnType<Game["browser"]>;

export const CREST = { shape: 2, colours: 5, symbol: "goat" };

export const me = async (browser: Browser) => (await browser.send("GET", "/api/me")).json<Me>().player!;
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
