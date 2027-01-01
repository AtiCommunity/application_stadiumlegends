import { expect, test } from "vitest";
import { createRandom } from "../../src/game/random.ts";
import { schedule } from "../../src/game/schedule.ts";

test("everything is told in order, with time to read it, before the final whistle", () => {
  const random = createRandom("schedule");
  for (let match = 0; match < 500; match++) {
    const minutes = [...new Set(Array.from({ length: 14 }, () => 1 + Math.floor(random() * 90)))].toSorted((a, b) => a - b);
    const { moments, halfTime } = schedule(minutes, 60);
    const first = moments.filter((_, index) => minutes[index]! <= 45);
    const times = [0, ...first, halfTime, ...moments.slice(first.length), 60];
    for (let index = 1; index < times.length; index++) expect(times[index]! - times[index - 1]!).toBeGreaterThan(2.49);
  }
});

test("fourteen moments in the first or in the last minutes still fit", () => {
  for (const from of [1, 77]) {
    const { moments, halfTime } = schedule(Array.from({ length: 14 }, (_, index) => from + index), 60);
    for (const time of [...moments, halfTime]) expect(time > 0 && time < 60).toBe(true);
  }
});

test("a lonely moment is told at its minute", () => {
  const { moments, halfTime } = schedule([30], 90);
  expect(moments[0]).toBeCloseTo(30);
  expect(halfTime).toBeCloseTo(45);
});
