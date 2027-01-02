import { globSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { POSITIONS } from "../../server/src/look.ts";

test("no two animations of the site share a name: the last one would play in place of the other", () => {
  const sheets = globSync("src/**/*.css", { cwd: `${import.meta.dirname}/..` });
  expect(sheets.length).toBeGreaterThan(1);
  const names = sheets.flatMap((sheet) =>
    [...readFileSync(`${import.meta.dirname}/../${sheet}`, "utf8").matchAll(/@keyframes\s+([\w-]+)/g)].map(([, name]) => name));
  expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([]);
});

test.each(POSITIONS)("a %s has a colour behind their portrait", (position) => {
  expect(readFileSync(`${import.meta.dirname}/../src/styles.css`, "utf8")).toContain(`.as-${position} {`);
});

test("only --wide and --narrow tell a computer from a phone: a tablet upright is as wide as one, and laid out as the other", () => {
  const styles = readFileSync(`${import.meta.dirname}/../src/styles.css`, "utf8");
  expect(styles.split("\n").filter((line) => line.startsWith("@media") && line.includes("768px"))).toEqual([]);
});
