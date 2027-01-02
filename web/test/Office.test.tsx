import { cleanup, render, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { App } from "../src/App.tsx";
import { Clerk, Office } from "../src/character/Office.tsx";
import { TIERS_FROM, tierOf } from "../src/tiers.ts";
import { PROGRESS } from "./helpers/progress.ts";
import { serve, ZOE } from "./helpers/server.ts";

// The ids of the paints change from one drawing to the next.
const plain = (html: string) => html.replace(/_r_\w+_/g, "");

test("the job agency has its own room, desk and clerk at each tier, which the content policy allows", () => {
  const drawn = TIERS_FROM.map((level) => tierOf(level)).flatMap((tier) => [<Office key="room" tier={tier} />, <Clerk key="clerk" tier={tier} />]).map((part) => {
    const { container, unmount } = render(part);
    expect(container.querySelector("[style], image"), "refused by the content policy").toBeNull();
    expect(container.textContent, "words would need a translation").not.toMatch(/\p{L}/u);
    for (const svg of container.querySelectorAll("svg")) expect(svg.getAttribute("aria-hidden")).toBe("true");
    const html = plain(container.innerHTML);
    unmount();
    return html;
  });
  expect(new Set(drawn).size).toBe(drawn.length);
});

test("the job agency grows more serious with the popularity of the player", async () => {
  vi.stubGlobal("scrollTo", () => {});
  const stage = async (level: number) => {
    serve({ "GET /api/me": { status: 200, body: ZOE }, "GET /api/progress": { status: 200, body: { ...PROGRESS, popularity: { level, points: 0, next: 110 } } } });
    history.replaceState(null, "", "/jobs");
    render(<App />);
    await waitFor(() => expect(document.querySelector(".stage .desk")).toBeTruthy());
    const drawn = [".scenery", ".portrait", ".desk"].map((part) => plain(document.querySelector(`.stage ${part}`)!.innerHTML));
    cleanup();
    return drawn;
  };
  const [nobody, star, legend] = [await stage(1), await stage(20), await stage(300)];
  star.forEach((part, index) => expect(part).not.toBe(nobody[index]));
  expect(legend).toEqual(star);
});
