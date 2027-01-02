/** Server startup: settings, database, then listening. */
import { deleteStaleGuests } from "./accounts/accounts.ts";
import { deleteOldSessions } from "./accounts/sessions.ts";
import { deleteOldTokens } from "./accounts/tokens.ts";
import { deleteOldMessages } from "./clubs/chat.ts";
import { deleteOldLetters } from "./letters/letters.ts";
import { appointSuccessors, closeEmptyClubs } from "./clubs/succession.ts";
import { buildApp } from "./app.ts";
import { ConfigError, loadConfig } from "./config.ts";
import { migrate } from "./db/migrate.ts";
import { createPool, transaction } from "./db/pool.ts";
import { gameDay } from "./game/day.ts";
import { lastKickOff } from "./game/kickoffs.ts";
import { arrangePlaces } from "./leagues/places.ts";
import { countFinished, turnSeason } from "./leagues/seasons.ts";
import { playKickOff } from "./matches/kickoff.ts";
import { deleteOldMatches } from "./matches/clean.ts";
import { smtpMailer } from "./mail/mailer.ts";
import { deleteOldDecisions } from "./moderation/admin.ts";
import { mailReports } from "./moderation/digest.ts";
import { deleteOldReports } from "./moderation/reports.ts";
import { startDay } from "./rankings/daily.ts";
import { checkTestMode } from "./test-mode.ts";

const HOUR = 3_600_000;
/** How late a kick-off may be. */
const WHISTLE = 2_000;

async function main(): Promise<void> {
  const config = loadConfig(process.env);
  const pool = createPool(config.databaseUrl);
  await migrate(pool);
  await checkTestMode(pool, config.testMode);
  const mailer = config.mail && smtpMailer(config.mail);
  const app = await buildApp({ config, pool, now: () => new Date(), ...(mailer ? { mailer } : {}) });
  if (!config.mail && !config.testMode) app.log.warn("no mail server is set: guests cannot make their account permanent");
  if (!config.legal.host || !config.legal.contact) app.log.warn("the legal pages are incomplete: LEGAL_HOST or CONTACT_EMAIL is empty");
  if (config.testMode) app.log.warn("test mode: every player can use the shortcuts");
  await app.listen({ host: "0.0.0.0", port: config.port });

  const clean = async () => {
    try {
      const guests = await deleteStaleGuests(pool, new Date());
      await deleteOldSessions(pool, new Date());
      await deleteOldTokens(pool, new Date());
      await deleteOldMatches(pool, new Date());
      await deleteOldMessages(pool, new Date());
      await deleteOldLetters(pool, new Date());
      await deleteOldReports(pool, new Date());
      await deleteOldDecisions(pool, new Date());
      await closeEmptyClubs(pool, new Date());
      await appointSuccessors(pool, new Date());
      await transaction(pool, arrangePlaces);
      if (guests > 0) app.log.info({ guests }, "stale guests deleted");
    } catch (error) {
      app.log.error({ errorName: describe(error) }, "cleaning failed, next try in an hour");
    }
  };
  void clean();

  const tell = async () => {
    try {
      if (mailer && config.legal.contact) await mailReports(pool, mailer, config.legal.contact, new Date());
    } catch (error) {
      app.log.error({ errorName: describe(error) }, "the message about the reports did not leave, next try in an hour");
    }
  };
  void tell();
  const cleaning = setInterval(() => {
    void clean();
    void tell();
  }, HOUR);

  let played = 0;
  let started = "";
  let playing = false;
  const play = async () => {
    const now = new Date();
    const kickOff = lastKickOff(now).getTime();
    if (playing) return;
    playing = true;
    try {
      await countFinished(pool, now);
      if (await turnSeason(pool, now)) app.log.info("a new season starts");
      const isNewDay = started !== gameDay(now);
      // Nobody plays against an empty place, and every fictional player has a name.
      if (isNewDay || played !== kickOff) await transaction(pool, arrangePlaces);
      if (isNewDay) await startDay(pool, now);
      started = gameDay(now);
      if (played === kickOff) return;
      const matches = await playKickOff(pool, now);
      played = kickOff;
      if (matches > 0) app.log.info({ matches }, "kick-off");
    } catch (error) {
      app.log.error({ errorName: describe(error) }, "the kick-off failed, next try in a moment");
    } finally {
      playing = false;
    }
  };
  void play();
  const whistle = setInterval(() => void play(), WHISTLE);

  let stopping = false;
  const shutdown = async () => {
    if (stopping) return;
    stopping = true;
    clearInterval(cleaning);
    clearInterval(whistle);
    await app.close();
    await pool.end();
    process.exit(0);
  };
  process.on("SIGTERM", () => void shutdown());
  process.on("SIGINT", () => void shutdown());
}

/** The name and code of an unexpected error, never its message: it may repeat a password. */
function describe(error: unknown): string {
  if (error instanceof ConfigError) return error.message;
  if (!(error instanceof Error)) return "unknown error";
  const code = "code" in error ? ` (${String(error.code)})` : "";
  return `${error.name}${code}`;
}

try {
  await main();
} catch (error) {
  console.error(`Cannot start: ${describe(error)}`);
  process.exit(1);
}
