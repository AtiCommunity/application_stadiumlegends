/** The coins and stars of a club: given by its members, spent on upgrades. Its balances are always the sums of its ledger. */
import type pg from "pg";
import { transaction } from "../db/pool.ts";
import { UPGRADES, upgradePrice, upgradeStars, type Currency, type Levels, type Upgrade } from "../game/club.ts";
import { changeState, move } from "../progress/player.ts";
import { Refusal } from "../progress/refusal.ts";
import { lockOwnClub } from "./roles.ts";

async function moveClub(client: pg.PoolClient, clubId: number, accountId: number | null, currency: Currency, amount: number, reason: string, now: Date): Promise<void> {
  await client.query(`UPDATE clubs SET ${currency} = ${currency} + $2 WHERE id = $1`, [clubId, amount]);
  await client.query("INSERT INTO club_ledger (club_id, account_id, currency, amount, reason, created_at) VALUES ($1, $2, $3, $4, $5, $6)",
    [clubId, accountId, currency, amount, reason, now]);
}

type Price = Record<Currency, number>;

/** The next level, or null at the last one. */
function priceOf(level: number): Price | null {
  const coins = upgradePrice(level);
  return coins === null ? null : { coins, stars: upgradeStars(level) };
}

async function buy(client: pg.PoolClient, clubId: number, accountId: number | null, upgrade: Upgrade, { coins, stars }: Price, now: Date): Promise<void> {
  await moveClub(client, clubId, accountId, "coins", -coins, upgrade, now);
  if (stars > 0) await moveClub(client, clubId, accountId, "stars", -stars, upgrade, now);
  await client.query(`UPDATE clubs SET ${upgrade} = ${upgrade} + 1 WHERE id = $1`, [clubId]);
}

/** Gives coins or stars to one's own club, for good. Answers its number, or null when the account has just been deleted. */
export async function donate(pool: pg.Pool, accountId: number, currency: Currency, amount: number, now: Date): Promise<number | null> {
  const done = await changeState(pool, accountId, now, async (state, client) => {
    const club = await lockOwnClub(client, accountId);
    if (state[currency] < amount) throw new Refusal(`no_${currency}`);
    await move(client, state, { currency, amount: -amount, reason: "donation" }, now);
    await moveClub(client, club.id, accountId, currency, amount, "donation", now);
    if (club.game !== null) await spendAlone(client, { ...club, [currency]: club[currency] + amount }, now);
    return club.id;
  });
  return done?.result ?? null;
}

/** The fictional president of a club run by the game buys the cheapest upgrade, as long as the money lasts. */
async function spendAlone(client: pg.PoolClient, club: Levels & Price & { id: number }, now: Date): Promise<void> {
  const levels = { stadium: club.stadium, coach: club.coach, manager: club.manager };
  let { coins, stars } = club;
  for (;;) {
    const cheapest = UPGRADES.toSorted((a, b) => levels[a] - levels[b])[0]!;
    const price = priceOf(levels[cheapest]);
    if (price === null || price.coins > coins || price.stars > stars) return;
    await buy(client, club.id, null, cheapest, price, now);
    coins -= price.coins;
    stars -= price.stars;
    levels[cheapest]++;
  }
}

export async function buyUpgrade(pool: pg.Pool, accountId: number, upgrade: Upgrade, now: Date): Promise<number> {
  return transaction(pool, async (client) => {
    const club = await lockOwnClub(client, accountId, "spend");
    const price = priceOf(club[upgrade]);
    if (price === null) throw new Refusal("last_level");
    if (club.coins < price.coins) throw new Refusal("no_club_coins");
    if (club.stars < price.stars) throw new Refusal("no_club_stars");
    await buy(client, club.id, accountId, upgrade, price, now);
    return club.id;
  });
}
