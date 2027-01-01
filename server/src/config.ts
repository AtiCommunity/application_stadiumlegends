/** Server settings. No message repeats a value: some of them are secret. */
export class ConfigError extends Error {
  override name = "ConfigError";
}

export interface Config {
  databaseUrl: string;
  /** Public address of the site, without a trailing slash. */
  baseUrl: string;
  port: number;
}

const LOCAL_HOSTS = ["localhost", "127.0.0.1"];

export function loadConfig(env: Record<string, string | undefined>): Config {
  const required = (name: string) => {
    const value = (env[name] ?? "").trim();
    if (value === "") throw new ConfigError(`missing environment variable: ${name}`);
    return value;
  };
  const invalid = (name: string, expected: string) => new ConfigError(`${name} is invalid, expected ${expected}`);

  const databaseUrl = required("DATABASE_URL");
  if (!/^postgres(ql)?:\/\//.test(databaseUrl)) throw invalid("DATABASE_URL", "a postgres:// address");

  const base = URL.parse(required("BASE_URL"));
  const secure = base?.protocol === "https:" || (base?.protocol === "http:" && LOCAL_HOSTS.includes(base.hostname));
  if (!base || !secure || base.href !== `${base.origin}/`) {
    throw invalid("BASE_URL", "https://domain-name without a path (http is accepted for localhost)");
  }

  const port = Number((env["PORT"] ?? "").trim() || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw invalid("PORT", "a port number");

  return { databaseUrl, baseUrl: base.origin, port };
}
