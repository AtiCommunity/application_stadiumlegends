/** Commands for whoever runs the server: see docs/hosting.md. */
import { ConfigError, loadConfig } from "./config.ts";
import { createPool } from "./db/pool.ts";
import { Mistake, runCommand } from "./moderation/admin.ts";

try {
  const pool = createPool(loadConfig(process.env).databaseUrl);
  try {
    console.log(await runCommand(pool, process.argv.slice(2), new Date()));
  } finally {
    await pool.end();
  }
} catch (error) {
  // The message of any other error may repeat a password.
  console.error(error instanceof Mistake || error instanceof ConfigError ? error.message : `Failed: ${error instanceof Error ? error.name : "unknown error"}`);
  process.exitCode = 1;
}
