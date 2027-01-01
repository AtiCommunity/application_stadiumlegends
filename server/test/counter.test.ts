import { expect, test } from "vitest";
import { createCounter } from "../src/security/counter.ts";

test("a key is full after its maximum, until the window ends", () => {
  let now = 0;
  const counter = createCounter({ max: 2, windowMs: 1000, now: () => new Date(now) });
  counter.add("a");
  expect(counter.isFull("a")).toBe(false);
  now = 900;
  counter.add("a");
  expect(counter.isFull("a")).toBe(true);
  expect(counter.isFull("b")).toBe(false);
  now = 1000;
  expect(counter.isFull("a")).toBe(false);
});

test("finished windows do not stay in memory", () => {
  let now = 0;
  const counter = createCounter({ max: 2, windowMs: 1000, now: () => new Date(now) });
  for (let n = 0; n < 500; n++) counter.add(`key ${n}`);
  expect(counter.size()).toBe(500);
  now = 1000;
  counter.add("late");
  expect(counter.size()).toBe(1);
});
