import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { App } from "../src/App.tsx";
import { en } from "../src/i18n/en.ts";
import { PROGRESS, TRAINING } from "./helpers/progress.ts";
import { serve, ZOE } from "./helpers/server.ts";

beforeEach(() => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
  vi.stubGlobal("scrollTo", () => {});
});

const ok = (body: unknown) => ({ status: 200, body });

async function open(progress: object, after: object = {}) {
  const server = serve({ "GET /api/me": ok(ZOE), "GET /api/progress": ok({ ...PROGRESS, ...progress }), "POST /api/physio": ok({ ...PROGRESS, ...progress, ...after }), "POST /api/physio/collect": ok({ ...PROGRESS, ...progress, ...after, energy: 65, physioWaiting: 0 }) });
  history.replaceState(null, "", "/");
  render(<App />);
  await userEvent.click(await screen.findByRole("link", { name: "Physio" }));
  return { server, lie: await screen.findByRole("button", { name: /Lie down/ }) };
}

test("a star gives energy back, even during a training", async () => {
  const { server, lie } = await open({ ...TRAINING, energy: 40, stars: 2 }, { stars: 1, physioVisits: 1, physioWaiting: 25 });
  expect(screen.getByText("10 of 10 today")).toBeTruthy();
  const scene = () => document.querySelector(".massage")!.classList;
  expect([...scene()]).toEqual(["massage"]);
  await userEvent.click(lie);
  const collect = await screen.findByRole("button", { name: en["gains.collect"] });
  expect(screen.getByRole("region", { name: en["gains.physio"] }).textContent).toContain("+25 Energy");
  expect(screen.getByText("Energy: 40 / 100")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Physio: finished, gains to collect" })).toBeTruthy();
  expect(server.sent("POST /api/physio")).toHaveLength(1);
  expect([...scene()]).toEqual(["massage", "rolled"]);
  await userEvent.click(collect);
  expect(await screen.findByText("Energy: 65 / 100")).toBeTruthy();
  expect(screen.getByText("9 of 10 today")).toBeTruthy();
  expect(server.sent("POST /api/physio")).toHaveLength(1);
  expect([...scene()]).toEqual(["massage", "rolled"]);
});

test("a visit made before the screen opened is not played again", async () => {
  await open({ energy: 40, stars: 2, physioVisits: 1 }, { energy: 65, stars: 1, physioVisits: 2 });
  expect(document.querySelector(".rolled, .jumped-on")).toBeNull();
});

test.each([
  ["no star", { energy: 40, stars: 0 }, en["error.no_stars"]],
  ["enough energy", { energy: 76, stars: 1 }, en["error.too_fresh"]],
  ["ten times already", { energy: 40, stars: 1, physioVisits: 10 }, en["error.physio_closed"]],
])("out of reach, it says why: %s", async (_name, progress, reason) => {
  const { server, lie } = await open(progress);
  expect(screen.getByText(reason)).toBeTruthy();
  expect(lie.getAttribute("aria-disabled")).toBe("true");
  await userEvent.click(lie);
  expect(server.sent("POST /api/physio")).toHaveLength(0);
});
