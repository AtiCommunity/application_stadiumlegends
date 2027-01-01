import { expect, test } from "vitest";
import { energyNow, MS_PER_ENERGY, nextEnergyAt } from "../../src/game/energy.ts";

const HOUR = 3_600_000;
const NOON = new Date("2027-01-04T12:00:00Z");
const later = (hours: number) => new Date(NOON.getTime() + hours * HOUR);

test("an idle player gets a little over 4 points back an hour, up to 100", () => {
  const saved = { energy: 20, at: NOON };
  expect(energyNow(saved, null, NOON)).toBe(20);
  expect(energyNow(saved, null, later(1))).toBeCloseTo(24.17, 2);
  expect(energyNow(saved, null, later(12))).toBe(70);
  expect(energyNow(saved, null, later(48))).toBe(100);
});

test("nothing comes back during a job or a training, only from its end on", () => {
  const saved = { energy: 20, at: NOON };
  expect(energyNow(saved, later(10), later(9))).toBe(20);
  expect(energyNow(saved, later(10), later(22))).toBe(70);
  // What ended before the energy was saved counts no more.
  expect(energyNow(saved, later(-5), later(12))).toBe(70);
});

test("the next point is known to the millisecond, and is really there then", () => {
  for (const energy of [0, 20, 20.5, 33.333333, 99.9]) {
    const next = nextEnergyAt(energy, NOON)!;
    expect(next.getTime() - NOON.getTime()).toBeLessThanOrEqual(MS_PER_ENERGY + 1);
    expect(energyNow({ energy, at: NOON }, null, next)).toBeGreaterThanOrEqual(Math.floor(energy) + 1);
  }
  expect(nextEnergyAt(100, NOON)).toBeNull();
});

test("looking often changes nothing", () => {
  let energy = 10;
  for (let minute = 0; minute < 600; minute++) energy = energyNow({ energy, at: later(minute / 60) }, null, later((minute + 1) / 60));
  expect(energy).toBeCloseTo(energyNow({ energy: 10, at: NOON }, null, later(10)), 3);
});
