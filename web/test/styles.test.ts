import { globSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";

test("no two animations of the site share a name: the last one would play in place of the other", () => {
  const sheets = globSync("src/**/*.css", { cwd: `${import.meta.dirname}/..` });
  expect(sheets.length).toBeGreaterThan(1);
  const names = sheets.flatMap((sheet) =>
    [...readFileSync(`${import.meta.dirname}/../${sheet}`, "utf8").matchAll(/@keyframes\s+([\w-]+)/g)].map(([, name]) => name));
  expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([]);
});
