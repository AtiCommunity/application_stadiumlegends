import pg from "pg";

// "bigint" identifiers read as numbers.
pg.types.setTypeParser(pg.types.builtins.INT8, Number);

export function createPool(url: string, schema?: string): pg.Pool {
  const pool = new pg.Pool({
    connectionString: url,
    max: 20,
    connectionTimeoutMillis: 5000,
    ...(schema ? { options: `-c search_path=${schema}` } : {}),
  });
  // Without a listener, a connection lost while idle would stop the process.
  pool.on("error", (error) => console.error(`database connection lost: ${error.name}`));
  return pool;
}

/** Runs `work` in a transaction, rolled back on any error. */
export async function transaction<T>(pool: pg.Pool, work: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
