import { randomBytes } from "node:crypto";
import { expect, test } from "vitest";
import { hashPassword, verifyPassword } from "../src/accounts/password.ts";

const password = randomBytes(12).toString("hex");

test("a password is verified against its own hash only", async () => {
  const hash = await hashPassword(password);
  expect(await verifyPassword(password, hash)).toBe(true);
  expect(await verifyPassword(`${password}x`, hash)).toBe(false);
  expect(await verifyPassword("", hash)).toBe(false);
});

test("the hash carries its parameters and a fresh salt, never the password", async () => {
  const [one, two] = await Promise.all([hashPassword(password), hashPassword(password)]);
  expect(one).toMatch(/^scrypt\$65536\$8\$2\$[\w-]+\$[\w-]+$/);
  expect(one).not.toBe(two);
  expect(one).not.toContain(password);
});

test("the same letters typed on another keyboard give the same password", async () => {
  expect(await verifyPassword(`caf\u00e9 ${password}`, await hashPassword(`cafe\u0301 ${password}`))).toBe(true);
});

test("without an account, the answer is no after the same work", async () => {
  const start = performance.now();
  expect(await verifyPassword(password, null)).toBe(false);
  expect(performance.now() - start).toBeGreaterThan(20);
});
