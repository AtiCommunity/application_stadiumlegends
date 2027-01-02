/** Server settings. No message repeats a value: some of them are secret. */
import { isAddress } from "./mail/address.ts";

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

/** Who runs this server. What is missing is shown as such. */
export interface LegalConfig {
  /** Name, address and telephone of the host. */
  host: string | null;
  publisher: string | null;
  contact: string | null;
}

export interface Config {
  databaseUrl: string;
  /** Public address of the site, without a trailing slash. */
  baseUrl: string;
  port: number;
  /** Null: the game runs without sending any mail. */
  mail: MailConfig | null;
  legal: LegalConfig;
  /** Shortcuts for a private test instance: see test-mode.ts. */
  testMode: boolean;
}

const MAIL_SETTINGS = ["SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD", "MAIL_FROM"];
const LOCAL_HOSTS = ["localhost", "127.0.0.1"];
/** Addresses of a local network, then those Hamachi (25.x) and Tailscale (100.64 to 100.127) give to their devices. */
const PRIVATE_HOST = /^(10\.\d+|192\.168|172\.(1[6-9]|2\d|3[01])|25\.\d+|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\.\d+\.\d+$|\.local$/;

export function loadConfig(env: Record<string, string | undefined>): Config {
  const required = (name: string) => {
    const value = (env[name] ?? "").trim();
    if (value === "") throw new ConfigError(`missing environment variable: ${name}`);
    return value;
  };
  const invalid = (name: string, expected: string) => new ConfigError(`${name} is invalid, expected ${expected}`);

  const databaseUrl = required("DATABASE_URL");
  if (!/^postgres(ql)?:\/\//.test(databaseUrl)) throw invalid("DATABASE_URL", "a postgres:// address");

  const mode = (env["TEST_MODE"] ?? "").trim();
  if (mode !== "" && mode !== "1") throw invalid("TEST_MODE", "1, or nothing for the real game");
  const testMode = mode === "1";

  const base = URL.parse(required("BASE_URL"));
  const plain = (host: string) => LOCAL_HOSTS.includes(host) || (testMode && PRIVATE_HOST.test(host));
  const secure = base?.protocol === "https:" || (base?.protocol === "http:" && plain(base.hostname));
  if (!base || !secure || base.href !== `${base.origin}/`) {
    throw invalid("BASE_URL", "https://domain-name without a path (http is accepted for localhost, and on a local network or a VPN in test mode)");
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

  const optional = (name: string) => (env[name] ?? "").trim() || null;
  const legal = { host: optional("LEGAL_HOST"), publisher: optional("LEGAL_PUBLISHER"), contact: optional("CONTACT_EMAIL") };
  if (legal.contact && !isAddress(legal.contact)) throw invalid("CONTACT_EMAIL", "one e-mail address alone");

  return { databaseUrl, baseUrl: base.origin, port: portOf("PORT", "3000"), mail, legal, testMode };
}
