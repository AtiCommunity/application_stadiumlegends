import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

test("only --wide and --narrow tell a computer from a phone: a tablet upright is as wide as one, and laid out as the other", () => {
  const styles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  const queries = styles.split("\n").filter((line) => line.startsWith("@media") && line.includes("768px"));
  expect(queries).toEqual([]);
});
