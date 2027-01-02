import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { App } from "../src/App.tsx";
import { PROGRESS, TRAINING } from "./helpers/progress.ts";
import { serve, VISITOR, ZOE } from "./helpers/server.ts";

beforeEach(() => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
  vi.stubGlobal("scrollTo", () => {});
});

const ok = (body: unknown) => ({ status: 200, body });

async function open(path: string, progress: object = {}) {
  serve({ "GET /api/me": ok(ZOE), "GET /api/progress": ok({ ...PROGRESS, ...progress }) });
  history.replaceState(null, "", path);
  render(<App />);
  await screen.findByRole("navigation", { name: "Screens" });
}

const purse = () => screen.getByRole("banner");

test("coins and stars stay at the top of every screen", async () => {
  await open("/", { coins: 12_345, stars: 6 });
  expect(await within(purse()).findByText("12,345")).toBeTruthy();
  expect(within(purse()).getByText("6")).toBeTruthy();
  await userEvent.click(screen.getByRole("link", { name: "Jobs" }));
  expect(within(purse()).getByText("12,345")).toBeTruthy();
});

test("the logo says the name of the game at the top of every screen", async () => {
  await open("/jobs");
  expect(within(purse()).getByRole("img", { name: "Stadium Legends" })).toBeTruthy();
});

test("the energy shows where it is spent", async () => {
  await open("/training", { energy: 35 });
  expect(await screen.findByText("Energy: 35 / 100")).toBeTruthy();
  await userEvent.click(screen.getByRole("link", { name: "Player" }));
  expect(screen.queryByText(/^Energy/)).toBeNull();
});

test("the button of what goes on carries the time left, on every screen", async () => {
  await open("/", TRAINING);
  const training = await screen.findByRole("link", { name: "Training" });
  await vi.waitFor(() => expect(training.textContent).toMatch(/^\d:\d\d$/));
  expect(screen.getByRole("link", { name: "Jobs" }).textContent).toBe("");
});

test("the bar names the current screen, and only that one", async () => {
  const names = () => screen.getByRole("navigation", { name: "Screens" }).textContent;
  await open("/wardrobe");
  expect(names()).toBe("Player");
  await userEvent.click(screen.getByRole("link", { name: "Snack bar" }));
  expect(names()).toBe("Snack bar");
  await userEvent.click(screen.getByRole("link", { name: "Settings" }));
  expect(names()).toBe("");
});

test("a player changes the language in the settings", async () => {
  await open("/");
  expect(screen.queryByRole("button", { name: "Français" })).toBeNull();
  await userEvent.click(screen.getByRole("link", { name: "Settings" }));
  await userEvent.click(screen.getByRole("button", { name: "Français" }));
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Réglages");
});

test("a visitor has no purse, and the language at the top", async () => {
  serve({ "GET /api/me": ok(VISITOR) });
  history.replaceState(null, "", "/");
  render(<App />);
  expect(within(purse()).getByRole("button", { name: "Français" })).toBeTruthy();
  expect(within(purse()).queryByText("Coins")).toBeNull();
});

test("the player's sheet shows the skills with the gear, what is worn, and opens the locker", async () => {
  serve({ "GET /api/me": ok({ ...ZOE, player: { ...ZOE.player!, outfit: { shirt: "bin-bag" } } }) });
  history.replaceState(null, "", "/");
  render(<App />);
  const sheet = await screen.findByRole("region", { name: "Your player" });
  // The bin bag gives two points of stamina.
  await vi.waitFor(() => expect(within(sheet).getByText("Stamina").closest("li")!.textContent).toBe("Stamina 12"));
  expect(within(sheet).getByText("Shooting").closest("li")!.textContent).toBe("Shooting 10");
  expect(within(sheet).getByRole("button", { name: "Head: nothing" })).toBeTruthy();
  await userEvent.click(within(sheet).getByRole("button", { name: "Shirt: Bin bag" }));
  expect(screen.getByRole("dialog", { name: "Locker" })).toBeTruthy();
});

test("a screen outside the bar has a button to the one before", async () => {
  const back = () => within(purse()).queryByRole("button", { name: "Back" });
  await open("/snacks");
  expect(back()).toBeNull();
  await userEvent.click(screen.getByRole("link", { name: "Settings" }));
  expect(location.pathname).toBe("/settings");
  await userEvent.click(back()!);
  await vi.waitFor(() => expect(location.pathname).toBe("/snacks"));
  expect(back()).toBeNull();
});

test("who comes straight to such a screen goes back to the one that leads to it", async () => {
  await open("/clubs/50");
  await userEvent.click(within(purse()).getByRole("button", { name: "Back" }));
  expect(location.pathname).toBe("/club");
});

test("the buttons call for what happened elsewhere: a message in the club, a match that ended", async () => {
  await open("/rankings", { news: { chat: true, requests: false, letters: 0 }, match: { id: 7, endsAt: PROGRESS.now, settled: true } });
  const bar = within(screen.getByRole("navigation", { name: "Screens" }));
  expect(await bar.findByRole("link", { name: "Club: something new" })).toBeTruthy();
  await userEvent.click(bar.getByRole("link", { name: "Player: something new" }));
  await userEvent.click(bar.getByRole("link", { name: "Jobs" }));
  expect(bar.getByRole("link", { name: "Player" })).toBeTruthy();
});
