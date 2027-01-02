import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { Boutique } from "../src/character/Boutique.tsx";
import { Canteen } from "../src/character/Canteen.tsx";
import { Cook, Seller } from "../src/character/Sellers.tsx";
import { TIERS_FROM, tierOf } from "../src/tiers.ts";

const TIERS = TIERS_FROM.map((level) => tierOf(level));

test("each shop has its own setting at each tier, which the content policy allows", () => {
  const drawn = [...TIERS.map((tier) => <Boutique key={tier} tier={tier} />), ...TIERS.map((tier) => <Canteen key={`snacks ${tier}`} tier={tier} />)].map((setting) => {
    const { container, unmount } = render(setting);
    const svg = container.querySelector("svg.scenery");
    expect(svg?.getAttribute("aria-hidden"), "a setting says nothing to a screen reader").toBe("true");
    expect(container.querySelector("[style], image"), "refused by the content policy").toBeNull();
    expect(container.textContent, "words would need a translation").not.toMatch(/\p{L}/u);
    const html = container.innerHTML;
    for (const [, id] of html.matchAll(/url\(#([^)]*)\)/g)) expect(container.querySelector(`[id="${id}"]`), id).toBeTruthy();
    unmount();
    return html;
  });
  expect(new Set(drawn).size).toBe(drawn.length);
});

test("someone else sells at each tier", () => {
  const drawn = TIERS.flatMap((tier) => [<Seller key="shop" tier={tier} />, <Cook key="snacks" tier={tier} />]).map((person) => {
    const { container, unmount } = render(person);
    expect(container.querySelector("[style], image"), "refused by the content policy").toBeNull();
    expect(container.textContent, "words would need a translation").not.toMatch(/\p{L}/u);
    const html = container.innerHTML.replace(/_r_\w+_/g, "");
    unmount();
    return html;
  });
  expect(new Set(drawn).size).toBe(TIERS.length * 2);
});
