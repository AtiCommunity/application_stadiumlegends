import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { SkillBar } from "../src/progress/SkillBar.tsx";

const [GREEN, YELLOW, ORANGE, RED] = ["#3f9a28", "#d9a400", "#e06f00", "#c8281e"];

/** How much of the bar each colour fills, from the bottom one to the top one. */
const fills = (own: number, total = own) =>
  [...render(<SkillBar own={own} total={total} />).container.querySelectorAll("rect")].map((rect) => [rect.getAttribute("fill"), Math.round(Number(rect.getAttribute("width")))]);
const ownFills = (points: number) => fills(points).filter(([colour]) => [GREEN, YELLOW, ORANGE, RED].includes(colour as string));

test("a skill under 100 fills a green bar", () => {
  expect(ownFills(10)).toEqual([[GREEN, 10]]);
  expect(ownFills(99)).toEqual([[GREEN, 99]]);
});

test("yellow, orange, then red start again above a full bar", () => {
  expect(ownFills(550)).toEqual([[GREEN, 100], [YELLOW, 50]]);
  expect(ownFills(5500)).toEqual([[GREEN, 100], [YELLOW, 100], [ORANGE, 50]]);
  expect(ownFills(55_000)).toEqual([[GREEN, 100], [YELLOW, 100], [ORANGE, 100], [RED, 50]]);
  expect(ownFills(1_000_000).at(-1)).toEqual([RED, 100]);
});

test("what the gear adds is lighter, and can be the first to reach the next colour", () => {
  expect(fills(20, 30)).toEqual([["#9be23c", 30], [GREEN, 20]]);
  expect(fills(90, 190)).toEqual([["#9be23c", 100], [GREEN, 90], ["#ffe14d", 10]]);
});
