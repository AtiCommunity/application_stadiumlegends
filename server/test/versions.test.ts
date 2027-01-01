import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const read = (name: string) => JSON.parse(readFileSync(new URL(`../../${name}`, import.meta.url), "utf8"));

test("every package, the lock file and the release manifest carry the same version", () => {
  const { version } = read("package.json");
  const lock = read("package-lock.json");
  expect(read(".release-please-manifest.json")["."]).toBe(version);
  for (const name of ["server", "web"]) {
    expect(read(`${name}/package.json`).version, name).toBe(version);
    expect(lock.packages[name].version, `${name} in the lock file`).toBe(version);
  }
  expect(lock.version).toBe(version);
});
