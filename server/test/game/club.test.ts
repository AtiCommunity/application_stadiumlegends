import { expect, test } from "vitest";
import { clubBonus, may, upgradePrice, upgradeStars, type ClubAction, type Role } from "../../src/game/club.ts";

test("an upgrade costs 110 coins, then 3% more each time, up to level 100", () => {
  expect([0, 1, 2, 99].map(upgradePrice)).toEqual([110, 113, 117, 2052]);
  expect(upgradePrice(100)).toBeNull();
});

test("above level 50, it also costs stars: one more every ten levels", () => {
  expect([0, 49, 50, 59, 60, 99, 100].map(upgradeStars)).toEqual([0, 0, 1, 1, 2, 5, 0]);
});

test("a level brings 0.5%, 1% for the manager", () => {
  for (const upgrade of ["stadium", "coach"] as const) expect([0, 1, 100].map((level) => clubBonus(upgrade, level))).toEqual([0, 0.005, 0.5]);
  expect([0, 1, 100].map((level) => clubBonus("manager", level))).toEqual([0, 0.01, 1]);
});

test("only the president appoints, excludes, changes the club and spends; captains accept, set the line-up and keep the chat clean", () => {
  const allowed = (role: Role) =>
    (["accept", "lineUp", "appoint", "exclude", "edit", "spend", "moderate"] as ClubAction[]).filter((action) => may(role, action));
  expect(allowed("president")).toEqual(["accept", "lineUp", "appoint", "exclude", "edit", "spend", "moderate"]);
  expect(allowed("captain")).toEqual(["accept", "lineUp", "moderate"]);
  expect(allowed("member")).toEqual([]);
});
