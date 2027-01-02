/** What the president and the captains decide. Every change answers the number of the club. */
import type pg from "pg";
import { transaction } from "../db/pool.ts";
import type { CrestDesign, ShirtDesign } from "../content/clubs.ts";
import type { Formation } from "../game/formation.ts";
import { may, type ClubAction, type Levels, type Role } from "../game/club.ts";
import { coachFor, type Tactic } from "../game/tactics.ts";
import { Refusal } from "../progress/refusal.ts";
import { dismiss, enter, isFull } from "./members.ts";

interface OwnClub extends Levels {
  id: number;
  game: string | null;
  coins: number;
  stars: number;
  role: Role;
  /** May change the shirt without being president. */
  tailor: boolean;
}

/** One's own club, locked until the end of the transaction, once sure that the role allows this action. */
export async function lockOwnClub(client: pg.PoolClient, accountId: number, action?: ClubAction): Promise<OwnClub> {
  await client.query("SELECT 1 FROM clubs WHERE id = (SELECT club_id FROM club_members WHERE account_id = $1) FOR UPDATE", [accountId]);
  // Read again under the lock: meanwhile, they may have been excluded or have handed over.
  const { rows: [club] } = await client.query<OwnClub>(
    "SELECT c.id, game, coins, stars, stadium, coach, manager, role, tailor FROM clubs c JOIN club_members m ON m.club_id = c.id WHERE account_id = $1", [accountId]);
  if (!club || (action && !may(club.role, action))) throw new Refusal("not_allowed");
  return club;
}

export async function answerRequest(pool: pg.Pool, accountId: number, asker: number, accept: boolean, now: Date): Promise<number> {
  return transaction(pool, async (client) => {
    const { id } = await lockOwnClub(client, accountId, "accept");
    const { rowCount } = await client.query("SELECT 1 FROM club_requests WHERE club_id = $1 AND account_id = $2", [id, asker]);
    if (!rowCount) throw new Refusal("request_gone");
    if (!accept) await client.query("DELETE FROM club_requests WHERE club_id = $1 AND account_id = $2", [id, asker]);
    else if (await isFull(client, id)) throw new Refusal("club_full");
    else if (!await enter(client, asker, id, "member", now)) throw new Refusal("request_gone");
    return id;
  });
}

/** Someone else of this club, or a refusal. */
async function checkMember(client: pg.PoolClient, clubId: number, accountId: number, other: number): Promise<void> {
  if (other === accountId) throw new Refusal("not_allowed");
  const { rowCount } = await client.query("SELECT 1 FROM club_members WHERE club_id = $1 AND account_id = $2", [clubId, other]);
  if (!rowCount) throw new Refusal("not_a_member");
}

/** Appointing a president hands the club over: the former one becomes captain. */
export async function appoint(pool: pg.Pool, accountId: number, other: number, role: Role): Promise<number> {
  return transaction(pool, async (client) => {
    const { id } = await lockOwnClub(client, accountId, "appoint");
    await checkMember(client, id, accountId, other);
    if (role === "president") await client.query("UPDATE club_members SET role = 'captain' WHERE account_id = $1", [accountId]);
    await client.query("UPDATE club_members SET role = $2 WHERE account_id = $1", [other, role]);
    return id;
  });
}

export async function exclude(pool: pg.Pool, accountId: number, other: number, now: Date): Promise<number> {
  return transaction(pool, async (client) => {
    const { id } = await lockOwnClub(client, accountId, "exclude");
    await checkMember(client, id, accountId, other);
    await dismiss(client, other, id, now);
    return id;
  });
}

/** Without words, an empty text: the club says nothing any more. */
export async function editClub(pool: pg.Pool, accountId: number, { crest, open, words }: { crest?: CrestDesign; open?: boolean; words?: string }): Promise<number> {
  return transaction(pool, async (client) => {
    const { id } = await lockOwnClub(client, accountId, "edit");
    await client.query("UPDATE clubs SET crest = coalesce($2, crest), open = coalesce($3, open), words = nullif(coalesce($4, words), '') WHERE id = $1", [id, crest ?? null, open ?? null, words ?? null]);
    return id;
  });
}

/** For the president, and those who were allowed to. */
export async function changeShirt(pool: pg.Pool, accountId: number, shirt: ShirtDesign): Promise<number> {
  return transaction(pool, async (client) => {
    const { id, game, role, tailor } = await lockOwnClub(client, accountId);
    if (game !== null || !(tailor || may(role, "edit"))) throw new Refusal("not_allowed");
    await client.query("UPDATE clubs SET shirt = $2 WHERE id = $1", [id, shirt]);
    return id;
  });
}

export async function allowShirt(pool: pg.Pool, accountId: number, other: number, allowed: boolean): Promise<number> {
  return transaction(pool, async (client) => {
    const { id } = await lockOwnClub(client, accountId, "appoint");
    await checkMember(client, id, accountId, other);
    await client.query("UPDATE club_members SET tailor = $2 WHERE account_id = $1", [other, allowed]);
    return id;
  });
}

/** `places` holds 11 members or nulls, in the order of the formation. */
export async function setLineup(pool: pg.Pool, accountId: number, { formation, tactic, places }: { formation: Formation; tactic: Tactic; places: (number | null)[] }): Promise<number> {
  return transaction(pool, async (client) => {
    const { id, coach } = await lockOwnClub(client, accountId, "lineUp");
    if (coach < coachFor(tactic)) throw new Refusal("unknown_tactic");
    await client.query("UPDATE clubs SET formation = $2, tactic = $3 WHERE id = $1", [id, formation, tactic]);
    await client.query("UPDATE club_members SET place = NULL WHERE club_id = $1 AND place IS NOT NULL", [id]);
    const wished = places.filter((member) => member !== null);
    const { rowCount } = await client.query(
      `UPDATE club_members m SET place = wish.place - 1 FROM unnest($2::bigint[]) WITH ORDINALITY AS wish (account_id, place)
       WHERE m.account_id = wish.account_id AND club_id = $1`, [id, places]);
    if (rowCount !== wished.length) throw new Refusal("not_a_member");
    return id;
  });
}
