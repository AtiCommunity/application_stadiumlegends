/** Server startup: settings, database, then listening. */
import { buildApp } from "./app.ts";
import { ConfigError, loadConfig } from "./config.ts";
import { migrate } from "./db/migrate.ts";
import { createPool } from "./db/pool.ts";

async function main(): Promise<void> {
  const config = loadConfig(process.env);
  const pool = createPool(config.databaseUrl);
  await migrate(pool);
  const app = await buildApp({ config, pool, now: () => new Date() });
  await app.listen({ host: "0.0.0.0", port: config.port });

  let stopping = false;
  const shutdown = async () => {
    if (stopping) return;
    stopping = true;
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
