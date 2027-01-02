import { readdirSync, readFileSync, statSync } from "node:fs";
import { expect, test } from "vitest";

const read = (name: string) => readFileSync(new URL(`../../${name}`, import.meta.url), "utf8");

/** Text of each service of a Compose file. */
function services(file = "compose.yaml"): Record<string, string> {
  const section = read(file).split(/^services:$/m)[1]!.split(/^(?=\S)/m)[0]!;
  const blocks = section.split(/^(?= {2}[a-z][\w-]*:$)/m).slice(1);
  return Object.fromEntries(blocks.map((block) => [block.trim().split(":")[0]!, block]));
}

const stage = (name: string) => read("Dockerfile").split(/^FROM /m).find((text) => text.split("\n")[0]!.endsWith(` AS ${name}`)) ?? "";
const settings = () => read(".env.example").split("\n").filter((line) => line !== "" && !line.startsWith("#"));

test("every variable of compose.yaml is in .env.example, and the other way round", () => {
  const used = new Set([...read("compose.yaml").matchAll(/\$\{([A-Z_]+)/g)].map((match) => match[1]!));
  expect([...used].sort()).toEqual([
    "BASE_URL", "CONTACT_EMAIL", "LEGAL_HOST", "LEGAL_PUBLISHER", "MAIL_FROM", "POSTGRES_PASSWORD", "SITE_ADDRESS", "SMTP_HOST", "SMTP_PASSWORD", "SMTP_PORT", "SMTP_USER",
  ]);
  expect(settings().map((line) => line.split("=")[0]!).sort()).toEqual([...used].sort());
});

test(".env.example holds no value", () => {
  for (const line of settings()) expect(line).toMatch(/^[A-Z_]+=$/);
});

test("only caddy publishes ports", () => {
  const all = services();
  expect(Object.keys(all).sort()).toEqual(["caddy", "db", "server"]);
  expect(Object.keys(all).filter((name) => /^\s+(ports|network_mode):/m.test(all[name]!))).toEqual(["caddy"]);
});

test("the test instance stays private and apart from the real game", () => {
  const { server, caddy, ...others } = services("compose.test.yaml");
  // Reachable from the machine itself only, unless .env says otherwise.
  expect(server!.match(/^ {6}- ".*"$/gm)).toEqual(['      - "${TEST_LISTEN:-127.0.0.1}:3001:3000"']);
  expect(server).toContain("image: stadium-legends-server-test\n");
  expect(services()["server"]).toContain("image: stadium-legends-server\n");
  // The shortcuts never reach the real game.
  expect(server).toContain('TEST_MODE: "1"');
  expect(read("compose.yaml") + read(".env.example")).not.toContain("TEST_MODE");
  expect(caddy).toContain("profiles:");
  expect(Object.keys(others)).toEqual(["db"]);
  expect(others["db"]).not.toContain("ports:");
});

test(".env is ignored by both Git and Docker", () => {
  expect(read(".gitignore").split("\n")).toContain(".env");
  const rules = read(".dockerignore").split("\n").filter((line) => line !== "" && !line.startsWith("#"));
  expect(rules[0]).toBe("*");
  expect(rules).toContain("**/.env*");
  expect(rules.filter((rule) => rule.startsWith("!") && rule.includes(".env"))).toEqual([]);
});

test("the server runs without privileges nor development tools", () => {
  const server = services()["server"]!;
  expect(server).toContain("target: server");
  expect(server).toContain("cap_drop: [ALL]");
  expect(server).toContain("no-new-privileges:true");
  expect(stage("server")).toMatch(/^USER 1000:1000$/m);
  expect(stage("server")).toContain("--omit=dev");
});

test("the site is built with every server file it imports", () => {
  const imported = new Set<string>();
  const web = new URL("../../web/src/", import.meta.url);
  for (const file of readdirSync(web, { recursive: true, encoding: "utf8" })) {
    if (!/\.tsx?$/.test(file)) continue;
    for (const match of readFileSync(new URL(file, web), "utf8").matchAll(/"(?:\.\.\/)+(server\/src\/[\w/.-]+)"/g)) imported.add(match[1]!);
  }
  expect([...imported]).toContain("server/src/api.ts");
  // Then what those files import themselves. Types alone disappear from the built site.
  for (const file of imported) {
    const url = new URL(`../../${file}`, import.meta.url);
    for (const match of readFileSync(url, "utf8").matchAll(/^import (?!type ).*"(\.[\w/.-]+)"/gm)) {
      imported.add(new URL(match[1]!, url).pathname.replace(/^.*\/(?=server\/src\/)/, ""));
    }
  }
  for (const file of imported) expect(stage("web-build")).toContain(file);
});

test("the nightly backup can be run, and stays out of Git", () => {
  expect(statSync(new URL("../../deploy/backup.sh", import.meta.url)).mode & 0o111).toBe(0o111);
  expect(read(".gitignore").split("\n")).toContain("backups/");
});
