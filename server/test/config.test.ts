import { expect, test } from "vitest";
import { ConfigError, loadConfig } from "../src/config.ts";

const valid = { DATABASE_URL: "postgres://x/y", BASE_URL: "https://game.example" };

test("port defaults to 3000", () => {
  expect(loadConfig(valid).port).toBe(3000);
});

test.each(["DATABASE_URL", "BASE_URL"])("%s is required and named in the error", (name) => {
  const env = { ...valid, [name]: "" };
  expect(() => loadConfig(env)).toThrow(ConfigError);
  expect(() => loadConfig(env)).toThrow(name);
});

test.each(["http://192.168.1.20:3001", "http://10.0.0.5:3001", "http://172.16.4.2", "http://172.31.4.2", "http://server.local:3001", "http://25.1.2.3:3001", "http://100.101.2.3:3001"])(
  "the test mode also accepts plain http on a local network or a VPN: %s", (url) => {
    expect(loadConfig({ ...valid, BASE_URL: url, TEST_MODE: "1" }).baseUrl).toBe(url);
    expect(() => loadConfig({ ...valid, BASE_URL: url })).toThrow("BASE_URL");
  });

test.each(["http://game.example", "http://8.8.8.8:3001", "http://172.32.0.1", "http://100.128.0.1", "http://192.168.1.20.game.example", "http://0.0.0.0:3001"])(
  "even in test mode, plain http is refused anywhere else: %s", (url) => {
    expect(() => loadConfig({ ...valid, BASE_URL: url, TEST_MODE: "1" })).toThrow("BASE_URL");
  });

test("the test mode is off unless asked for, and accepts nothing unclear", () => {
  expect(loadConfig(valid).testMode).toBe(false);
  expect(loadConfig({ ...valid, TEST_MODE: "1" }).testMode).toBe(true);
  expect(() => loadConfig({ ...valid, TEST_MODE: "no" })).toThrow("TEST_MODE");
});

test.each(["abc", "0", "70000", "3000.5"])("port %s is refused", (port) => {
  expect(() => loadConfig({ ...valid, PORT: port })).toThrow("PORT");
});

test.each(["game.example", "http://game.example", "https://game.example/path"])("base address %s is refused", (url) => {
  expect(() => loadConfig({ ...valid, BASE_URL: url })).toThrow("BASE_URL");
});

test("plain http is accepted for localhost", () => {
  expect(loadConfig({ ...valid, BASE_URL: "http://localhost:3000" }).baseUrl).toBe("http://localhost:3000");
});

test("a wrong database address is refused without being repeated", () => {
  const load = () => loadConfig({ ...valid, DATABASE_URL: "mysql://private-host/db" });
  expect(load).toThrow("DATABASE_URL");
  expect(load).not.toThrow("private-host");
});

const mail = { SMTP_HOST: "smtp.game.example", SMTP_USER: "game", SMTP_PASSWORD: "x", MAIL_FROM: "Stadium Legends <game@game.example>" };

test("without mail settings, the game has no mail", () => {
  expect(loadConfig(valid).mail).toBeNull();
});

test("mail settings are read, with TLS from the start by default", () => {
  expect(loadConfig({ ...valid, ...mail }).mail)
    .toEqual({ host: "smtp.game.example", port: 465, user: "game", password: "x", from: mail.MAIL_FROM });
  expect(loadConfig({ ...valid, ...mail, SMTP_PORT: "587" }).mail?.port).toBe(587);
});

test.each(Object.keys(mail))("mail settings go together: without %s, the error names it", (name) => {
  expect(() => loadConfig({ ...valid, ...mail, [name]: "" })).toThrow(name);
});

test("the legal details are optional, and read without the spaces around", () => {
  expect(loadConfig(valid).legal).toEqual({ host: null, publisher: null, contact: null });
  const details = { LEGAL_HOST: " Example Hosting, 1 Example Street ", LEGAL_PUBLISHER: "Someone", CONTACT_EMAIL: "hello@game.example" };
  expect(loadConfig({ ...valid, ...details }).legal)
    .toEqual({ host: "Example Hosting, 1 Example Street", publisher: "Someone", contact: "hello@game.example" });
});

test.each(["hello", "hello@game", "a@game.example, b@game.example", "Me <me@game.example>"])("contact address %s is refused", (address) => {
  expect(() => loadConfig({ ...valid, CONTACT_EMAIL: address })).toThrow("CONTACT_EMAIL");
});
