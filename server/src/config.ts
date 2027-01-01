/** Server settings. No message repeats a value: some of them are secret. */
export class ConfigError extends Error {
  override name = "ConfigError";
}

export interface MailConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  /** Sender, as "Name <address>". */
  from: string;
}

export interface Config {
  databaseUrl: string;
  /** Public address of the site, without a trailing slash. */
  baseUrl: string;
  port: number;
  /** Null: the game runs without sending any mail. */
  mail: MailConfig | null;
  /** Shortcuts for a private test instance: see test-mode.ts. */
  testMode: boolean;
}

const MAIL_SETTINGS = ["SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD", "MAIL_FROM"];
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

  const portOf = (name: string, usual: string) => {
    const port = Number((env[name] ?? "").trim() || usual);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw invalid(name, "a port number");
    return port;
  };

  // All the mail settings or none: a half-filled file is a mistake, not a choice.
  const wantsMail = MAIL_SETTINGS.some((name) => (env[name] ?? "").trim() !== "");
  const mail = wantsMail
    ? {
      host: required("SMTP_HOST"),
      port: portOf("SMTP_PORT", "465"),
      user: required("SMTP_USER"),
      password: required("SMTP_PASSWORD"),
      from: required("MAIL_FROM"),
    }
    : null;

  const testMode = (env["TEST_MODE"] ?? "").trim();
  if (testMode !== "" && testMode !== "1") throw invalid("TEST_MODE", "1, or nothing for the real game");

  return { databaseUrl, baseUrl: base.origin, port: portOf("PORT", "3000"), mail, testMode: testMode === "1" };
}
