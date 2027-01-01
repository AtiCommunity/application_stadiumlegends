import { expect, test } from "vitest";
import { clubBonus, coachThousandths, may, upgradePrice, type ClubAction, type Role } from "../../src/game/club.ts";
import { matchReward } from "../../src/game/grades.ts";

test("an upgrade costs 110 coins, then 3% more each time, up to level 100", () => {
  expect([0, 1, 2, 99].map(upgradePrice)).toEqual([110, 113, 117, 2052]);
  expect(upgradePrice(100)).toBeNull();
});

test("a level brings 0.5%", () => {
  expect([0, 1, 100].map(clubBonus)).toEqual([0, 0.005, 0.5]);
  expect([0, 1, 100].map(coachThousandths)).toEqual([0, 5, 500]);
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
  expect(matchReward(7, "win", { stadium: 80, coach: 80, manager: 0 })).toEqual({ coins: 42, popularity: 10 });
  expect(matchReward(7, "win", { stadium: 0, coach: 80, manager: 80 })).toEqual({ coins: 30, popularity: 14 });
});
