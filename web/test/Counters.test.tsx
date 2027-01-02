import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { Boutique, Canteen } from "../src/character/Counters.tsx";

test("each shop has its own setting, which the content policy allows", () => {
  const drawn = [<Boutique key="shop" />, <Canteen key="snacks" />].map((setting) => {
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
  expect(drawn[0]).not.toBe(drawn[1]);
});
