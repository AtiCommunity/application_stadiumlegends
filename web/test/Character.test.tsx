import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { FEATURES, LOOK_OPTIONS, type Look } from "../../server/src/look.ts";
import { Character } from "../src/character/Character.tsx";

const first = Object.fromEntries(FEATURES.map((feature) => [feature, 0])) as Look;
// Everything visible at once: a bald, shaved player would hide the hair colours.
const hairy: Look = { ...first, facialHair: 1 };

/** The markup without the identifiers, which change on every drawing. */
function draw(look: Look): string {
  const { container, unmount } = render(<Character look={look} label="Player" />);
  const markup = container.innerHTML.replace(/id="[^"]*"/g, "").replace(/url\(#[^)]*\)/g, "url()");
  unmount();
  return markup;
}

test.each(FEATURES)("every choice of %s has its own drawing", (feature) => {
  const drawings = Array.from({ length: LOOK_OPTIONS[feature] }, (_, choice) => draw({ ...hairy, [feature]: choice }));
  expect(new Set(drawings).size).toBe(LOOK_OPTIONS[feature]);
});

test("a choice that no longer exists is drawn like the first one", () => {
  expect(draw({ ...hairy, nose: 99 })).toBe(draw({ ...hairy, nose: 0 }));
});

test("the drawing has one layer per gear slot", () => {
  const { container } = render(<Character look={first} label="Player" />);
  const layers = [...container.querySelectorAll("[data-layer]")].map((layer) => layer.getAttribute("data-layer"));
  expect(layers.toSorted()).toEqual(["accessory", "boots", "gloves", "head", "shirt", "shorts", "socks"]);
});

test("the drawing is an image with a name", () => {
  const { getByRole } = render(<Character look={first} label="Zoé, goalkeeper" />);
  expect(getByRole("img", { name: "Zoé, goalkeeper" }).tagName).toBe("svg");
});

test("the content policy allows the drawing", () => {
  const markup = draw(hairy);
  expect(markup).not.toMatch(/style=|data:|<style|<script|href=/);
});

test("two characters on one page share no identifier, and every reference has its target", () => {
  const { container } = render(
    <>
      <Character look={first} label="One" />
      <Character look={hairy} label="Two" />
    </>,
  );
  const ids = [...container.querySelectorAll("[id]")].map((element) => element.id);
  expect(new Set(ids).size).toBe(ids.length);
  const wanted = [...container.innerHTML.matchAll(/url\(#([^)]+)\)/g)].map((match) => match[1]!);
  expect(wanted.filter((id) => !ids.includes(id))).toEqual([]);
});
