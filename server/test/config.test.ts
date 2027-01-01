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
  const load = () => loadConfig({ ...valid, DATABASE_URL: "mysql://user:hunter2@host/db" });
  expect(load).toThrow("DATABASE_URL");
  expect(load).not.toThrow("hunter2");
});
