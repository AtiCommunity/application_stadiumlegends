import type pg from "pg";
import { transaction } from "../db/pool.ts";
import { gameDay } from "../game/day.ts";
import type { Mailer } from "../mail/mailer.ts";

/** Tells `to` about the reports that no message has told about yet. Once a day at most, whatever the number of servers. */
export async function mailReports(pool: pg.Pool, mailer: Mailer, to: string, now: Date): Promise<void> {
  await transaction(pool, async (client) => {
    const fresh = "closed_at IS NULL AND NOT mailed";
    if (!(await client.query(`SELECT 1 FROM reports WHERE ${fresh} LIMIT 1`)).rowCount) return;
    const first = await client.query(
      `INSERT INTO settings (key, value) VALUES ('reports_mailed_on', $1)
       ON CONFLICT (key) DO UPDATE SET value = excluded.value WHERE settings.value <> excluded.value`, [gameDay(now)]);
    if (!first.rowCount) return;
    const { rowCount } = await client.query(`UPDATE reports SET mailed = true WHERE ${fresh}`);
    // If it cannot leave, nothing above is kept: the next try sends it.
    await mailer.send({
      to,
      subject: `Stadium Legends: ${rowCount} new ${rowCount === 1 ? "report" : "reports"}`,
      text: `Players have reported names or messages: ${rowCount} since the last message.

Read them on the server, in the folder of the game:

docker compose exec server node src/admin.ts reports
`,
    });
  });
}
