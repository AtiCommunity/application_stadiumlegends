import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { FOODS } from "../../server/src/content/foods.ts";
import { ITEMS } from "../../server/src/content/items.ts";
import { SLOTS, type Outfit } from "../../server/src/game/gear.ts";
import { Character } from "../src/character/Character.tsx";
import { finishOf, FINISHES, foodFinishOf } from "../src/character/finish.ts";
import { FoodDrawing } from "../src/character/Food.tsx";
import { ItemDrawing } from "../src/character/ItemDrawing.tsx";
import { itemLine, itemName } from "../src/progress/names.ts";
import { en } from "../src/i18n/en.ts";
import { LOOK } from "./helpers/server.ts";

const items = Object.entries(ITEMS);

/** An item of each slot, sold from level 1. */
const FIRST = Object.fromEntries(SLOTS.map((slot) => [slot, items.find(([, item]) => item.slot === slot)![0]]));

/** What each layer shows, without the identifiers, which change on every drawing. */
function draw(outfit: Outfit) {
  const { container, unmount } = render(<Character look={LOOK} outfit={outfit} label="Player" />);
  const layers = Object.fromEntries([...container.querySelectorAll("[data-layer]")].map((layer) =>
    [layer.getAttribute("data-layer"), layer.innerHTML.replace(/id="[^"]*"/g, "").replace(/url\(#[^)]*\)/g, "url()")]));
  unmount();
  return layers;
}

const dayOne = draw({});

test.each(items)("%s is drawn in its own layer and changes no other", (id, { slot }) => {
  const dressed = draw({ [slot]: id });
  expect(dressed[slot]).not.toBe("");
  for (const other of SLOTS) {
    if (other === slot) expect(dressed[other]).not.toBe(dayOne[other]);
    else expect(dressed[other], other).toBe(dayOne[other]);
  }
});

test.each(SLOTS)("the items of %s all look different", (slot) => {
  const drawings = items.filter(([, item]) => item.slot === slot).map(([id]) => draw({ [slot]: id })[slot]);
  expect(new Set(drawings).size).toBe(8);
});

test("everything on the menu of the snack bar has its own drawing", () => {
  const drawings = Object.keys(FOODS).map((food) => {
    const { container, unmount } = render(<FoodDrawing food={food} />);
    const drawing = container.querySelector("svg")!.innerHTML.replace(/id="[^"]*"/g, "").replace(/url\(#[^)]*\)/g, "url()");
    unmount();
    expect(drawing, food).not.toBe("");
    return drawing;
  });
  expect(new Set(drawings).size).toBe(drawings.length);
});

test("an item that left the game, or sits in the wrong slot, leaves the outfit of the first day", () => {
  const boots = items.find(([, item]) => item.slot === "boots")![0];
  expect(draw({ shirt: "gone", head: boots })).toEqual(dayOne);
});

test("the content policy allows every item, and references find their target", () => {
  const { container } = render(
    <>
      {items.map(([id]) => <ItemDrawing key={id} item={id} />)}
      {[1, 2, 3, 4, 7].flatMap((version) => SLOTS.map((slot) => <ItemDrawing key={`${slot}${version}`} item={`${FIRST[slot]}+${version}`} />))}
      {Object.keys(FOODS).map((id) => <FoodDrawing key={id} food={id} />)}
      {[1, 2, 3, 4, 7].map((version) => <FoodDrawing key={version} food={`stale-bread+${version}`} />)}
      <Character look={LOOK} outfit={Object.fromEntries(items.map(([id, item]) => [item.slot, id]))} label="Player" />
    </>,
  );
  expect(container.innerHTML).not.toMatch(/style=|data:|<style|<script|href=/);
  const ids = [...container.querySelectorAll("[id]")].map((element) => element.id);
  expect(new Set(ids).size).toBe(ids.length);
  const wanted = [...container.innerHTML.matchAll(/url\(#([^)]+)\)/g)].map((match) => match[1]!);
  expect(wanted.filter((id) => !ids.includes(id))).toEqual([]);
});

test("every item and food has a name and a line", () => {
  for (const id of Object.keys(ITEMS)) for (const key of [`item.${id}`, `item.${id}.line`]) expect(Object.hasOwn(en, key), key).toBe(true);
  for (const id of Object.keys(FOODS)) for (const key of [`food.${id}`, `food.${id}.line`]) expect(Object.hasOwn(en, key), key).toBe(true);
});

test("an item that came back better keeps its drawing", () => {
  expect(draw({ shirt: "bin-bag+2" })).toEqual(draw({ shirt: "bin-bag" }));
});

test("the more points an item gives, the stronger it looks, without end", () => {
  const ranks = ["bin-bag", "itchy-jumper", ...[1, 2, 3, 4, 6, 7, 1000].map((version) => `bin-bag+${version}`)].map((id) => FINISHES.indexOf(finishOf(id)));
  expect(ranks).toEqual([0, 1, 2, 3, 4, 5, 5, 6, 6]);
  for (const [id, { rarity }] of items) if (rarity === "legendary") for (const level of ["", "+20", "+300"]) expect(finishOf(id + level), id).toBe("legendary");
});

test.each(SLOTS)("every finish of the %s has its own look", (slot) => {
  const looks = ["", "+1", "+2", "+3", "+4", "+7"].map((version) => {
    const { container, unmount } = render(<ItemDrawing item={FIRST[slot] + version} />);
    const look = container.innerHTML;
    unmount();
    return look.replace(/id="[^"]*"/g, "").replace(/url\(#[^)]*\)/g, "url()");
  });
  expect(new Set(looks).size).toBe(looks.length);
});

test("a legendary item keeps its name and its line as it grows, and wears more than any other", () => {
  const t = ((key: keyof typeof en) => en[key]) as Parameters<typeof itemName>[0];
  expect([itemName(t, "wire-halo+37"), itemLine(t, "wire-halo+37")]).toEqual([en["item.wire-halo"], en["item.wire-halo.line"]]);
  const parts = (item: string) => {
    const { container, unmount } = render(<ItemDrawing item={item} />);
    const count = container.querySelectorAll("[data-added]").length;
    unmount();
    return count;
  };
  for (const [id, { slot, rarity }] of items) if (rarity === "legendary") expect(parts(`${id}+70`), id).toBeGreaterThan(parts(`${FIRST[slot]}+7`));
});

test("the stronger a dish or a drink, the stronger it looks", () => {
  const looks = ["stale-bread", "concrete-lasagne", ...[1, 2, 3, 4, 7, 1000].map((version) => `stale-bread+${version}`)].map(foodFinishOf);
  expect(looks).toEqual([...FINISHES.filter((finish) => finish !== "legendary"), "space"]);
  expect(["hose-water", "boss-lemonade", "golden-smoothie"].map(foodFinishOf)).toEqual(["plain", "grimy", "shiny"]);
});

test.each(["socks", "boots", "gloves"] as const)("on their own, the two halves of the %s stand close to each other", (slot) => {
  const { container } = render(<ItemDrawing item={FIRST[slot]} />);
  const halves = [...container.querySelectorAll("clipPath rect")].map((half) => [half.getAttribute("x"), half.getAttribute("width")]);
  expect(halves).toEqual([["-400", "400"], ["0", "400"]]);
  const left = container.querySelector('g[clip-path$="-1)"]')!.parentElement!.getAttribute("transform");
  expect(left).toMatch(/^translate\(/);
});
