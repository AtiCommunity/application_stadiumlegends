import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const read = (name: string) => readFileSync(new URL(`../../${name}`, import.meta.url), "utf8");
const workflow = () => read(".github/workflows/pr-title.yml");
const list = (name: string) => workflow().match(new RegExp(`^ +${name}: (.+)$`, "m"))![1]!.split("|");

/** Runs the script of the workflow on a title, as the CI does. */
function accepts(title: string): boolean {
  const script = workflow().split(/^ +run: \|$/m)[1]!.replace(/^ {10}/gm, "");
  const env = { PATH: process.env["PATH"], TITLE: title, TYPES: list("TYPES").join("|"), SCOPES: list("SCOPES").join("|") };
  return spawnSync("bash", ["-e", "-c", script], { env }).status === 0;
}

test("a title with a type, a known scope and a description passes", () => {
  for (const title of ["feat(shop): sell hats", "fix(web): keep `$(exit 1)` as text", "feat(server)!: drop a route"]) {
    expect(accepts(title), title).toBe(true);
  }
});

test("any other title is refused", () => {
  for (const title of ["feat: sell hats", "feat(): sell hats", "feat(hats): sell hats", "hat(shop): sell hats", "feat(shop):", "feat(shop) sell hats", "Sell hats", "feat(shop,club): sell hats"]) {
    expect(accepts(title), title).toBe(false);
  }
});

test("the types are those of the changelog", () => {
  const config = JSON.parse(read("release-please-config.json")) as { packages: { ".": { "changelog-sections": { type: string }[] } } };
  expect(list("TYPES").sort()).toEqual(config.packages["."]["changelog-sections"].map(({ type }) => type).sort());
});

test("CLAUDE.md explains every scope, and no other", () => {
  const explained = read("CLAUDE.md").split("## Scopes\n")[1]!.split("\n## ")[0]!;
  expect([...explained.matchAll(/^- `([a-z]+)`:/gm)].map((match) => match[1]!)).toEqual(list("SCOPES"));
});
