import { expect, test } from "vitest";
import { clubBonus, coachHundredths, may, upgradePrice, type ClubAction, type Role } from "../../src/game/club.ts";
import { matchReward } from "../../src/game/grades.ts";

test("an upgrade costs 500 coins, then 12% more each time, up to level 20", () => {
  expect([0, 1, 2, 19].map(upgradePrice)).toEqual([500, 560, 627, 4306]);
  expect(upgradePrice(20)).toBeNull();
});

test("a level brings 2%", () => {
  expect([0, 1, 20].map(clubBonus)).toEqual([0, 0.02, 0.4]);
  expect([0, 1, 20].map(coachHundredths)).toEqual([0, 2, 40]);
});

test("only the president appoints, excludes, changes the club and spends; captains accept and set the line-up", () => {
  const allowed = (role: Role) =>
    (["accept", "lineUp", "appoint", "exclude", "edit", "spend"] as ClubAction[]).filter((action) => may(role, action));
  expect(allowed("president")).toEqual(["accept", "lineUp", "appoint", "exclude", "edit", "spend"]);
  expect(allowed("captain")).toEqual(["accept", "lineUp"]);
  expect(allowed("member")).toEqual([]);
});

test("the stadium raises the coins of a match, the manager its popularity", () => {
  expect(matchReward(7, "win")).toEqual({ coins: 30, popularity: 10 });
  expect(matchReward(7, "win", { stadium: 20, coach: 20, manager: 0 })).toEqual({ coins: 42, popularity: 10 });
  expect(matchReward(7, "win", { stadium: 0, coach: 20, manager: 20 })).toEqual({ coins: 30, popularity: 14 });
});
