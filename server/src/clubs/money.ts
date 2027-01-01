/** The coins of a club: given by its members, spent on upgrades. Its balance is always the sum of its ledger. */
import type pg from "pg";
import { transaction } from "../db/pool.ts";
import { UPGRADES, upgradePrice, type Levels, type Upgrade } from "../game/club.ts";
import { changeState, move } from "../progress/player.ts";
import { Refusal } from "../progress/refusal.ts";
import { lockOwnClub } from "./roles.ts";

async function moveClub(client: pg.PoolClient, clubId: number, accountId: number | null, amount: number, reason: string, now: Date): Promise<void> {
  await client.query("UPDATE clubs SET coins = coins + $2 WHERE id = $1", [clubId, amount]);
  await client.query("INSERT INTO club_ledger (club_id, account_id, amount, reason, created_at) VALUES ($1, $2, $3, $4, $5)",
    [clubId, accountId, amount, reason, now]);
}

async function buy(client: pg.PoolClient, clubId: number, accountId: number | null, upgrade: Upgrade, price: number, now: Date): Promise<void> {
  await moveClub(client, clubId, accountId, -price, upgrade, now);
  await client.query(`UPDATE clubs SET ${upgrade} = ${upgrade} + 1 WHERE id = $1`, [clubId]);
}

/** Gives coins to one's own club, for good. Answers its number, or null when the account has just been deleted. */
export async function donate(pool: pg.Pool, accountId: number, coins: number, now: Date): Promise<number | null> {
  const done = await changeState(pool, accountId, now, async (state, client) => {
    const club = await lockOwnClub(client, accountId);
    if (state.coins < coins) throw new Refusal("no_coins");
    await move(client, state, { currency: "coins", amount: -coins, reason: "donation" }, now);
    await moveClub(client, club.id, accountId, coins, "donation", now);
    if (club.game !== null) await spendAlone(client, { ...club, coins: club.coins + coins }, now);
    return club.id;
  });
  return done?.result ?? null;
}

/** The fictional president of a club run by the game buys the cheapest upgrade, as long as the money lasts. */
async function spendAlone(client: pg.PoolClient, club: Levels & { id: number; coins: number }, now: Date): Promise<void> {
  const levels = { stadium: club.stadium, coach: club.coach, manager: club.manager };
  let { coins } = club;
  for (;;) {
    const cheapest = UPGRADES.toSorted((a, b) => levels[a] - levels[b])[0]!;
    const price = upgradePrice(levels[cheapest]);
    if (price === null || price > coins) return;
    await buy(client, club.id, null, cheapest, price, now);
    coins -= price;
    levels[cheapest]++;
  }
}

export async function buyUpgrade(pool: pg.Pool, accountId: number, upgrade: Upgrade, now: Date): Promise<number> {
  return transaction(pool, async (client) => {
    const club = await lockOwnClub(client, accountId, "spend");
    const price = upgradePrice(club[upgrade]);
    if (price === null) throw new Refusal("last_level");
    if (club.coins < price) throw new Refusal("no_club_coins");
    await buy(client, club.id, accountId, upgrade, price, now);
    return club.id;
  });
}
