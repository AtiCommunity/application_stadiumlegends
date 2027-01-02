import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { App } from "../src/App.tsx";
import { en } from "../src/i18n/en.ts";
import { PROGRESS } from "./helpers/progress.ts";
import { serve, ZOE } from "./helpers/server.ts";

beforeEach(() => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
  vi.stubGlobal("scrollTo", () => {});
  history.replaceState(null, "", "/training");
});

const ok = (body: unknown) => ({ status: 200, body });

test("the real game shows no shortcut", async () => {
  serve({ "GET /api/me": ok(ZOE) });
  render(<App />);
  await screen.findByRole("heading", { level: 1 });
  expect(screen.queryByTitle(en["test.title"])).toBeNull();
});

test("a shortcut is sent, then the screen shows the new progress", async () => {
  const server = serve({
    "GET /api/me": ok({ ...ZOE, testMode: true }),
    "GET /api/progress": [ok(PROGRESS), ok({ ...PROGRESS, coins: 1100 })],
    "POST /api/test/gain": { status: 204 },
  });
  render(<App />);
  await userEvent.click(await screen.findByTitle(en["test.title"]));
  await userEvent.click(screen.getByRole("button", { name: "+1,000 Coins" }));
  expect(await screen.findByText("1,100")).toBeTruthy();
  expect(server.sent("POST /api/test/gain")).toEqual([{ gain: "coins", amount: 1000 }]);
  // The menu stays open, ready for the next one.
  expect(screen.getByTitle(en["test.title"]).closest("details")!.open).toBe(true);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "+1,000 Coins" }));
  expect(screen.getByText(`Done: +1,000 Coins`)).toBeTruthy();
});

test("the latest e-mail opens from the panel, even without a player", async () => {
  history.replaceState(null, "", "/forgot");
  serve({
    "GET /api/me": ok({ player: null, account: "none", testMode: true }),
    "GET /api/test/mail": [{ status: 404, body: { error: "no_mail" } }, ok({ link: "/reset#token=abc" })],
  });
  render(<App />);
  await userEvent.click(await screen.findByTitle(en["test.title"]));
  // The other shortcuts need a player.
  expect(screen.queryByRole("button", { name: "+1,000 Coins" })).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: en["test.mail"] }));
  expect(await screen.findByText(en["error.no_mail"])).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: en["test.mail"] }));
  expect(await screen.findByRole("heading", { name: en["reset.title"] })).toBeTruthy();
  expect(location.hash).toBe("#token=abc");
});

async function openWindow() {
  const server = serve({
    "GET /api/me": ok({ ...ZOE, testMode: true }),
    "GET /api/progress": ok(PROGRESS),
    "POST /api/test": { status: 204 },
  });
  render(<App />);
  const button = await screen.findByTitle(en["test.title"]);
  await userEvent.click(button);
  const panel = within(button.closest("details")!);
  return { server, button, panel, press: (name: string) => userEvent.click(panel.getByRole("button", { name })) };
}

test("each tab shows its own shortcuts", async () => {
  const { server, panel, press } = await openWindow();
  expect(panel.queryByRole("button", { name: en["test.energy"] })).toBeNull();
  await press(en["test.group.player"]);
  expect(panel.queryByRole("button", { name: "+1,000 Coins" })).toBeNull();
  expect(panel.queryByText(en["test.round.what"])).toBeNull();
  await press(en["test.energy"]);
  await press(en["test.group.club"]);
  expect(panel.getByText(en["test.round.what"])).toBeTruthy();
  await press(en["test.match"]);
  expect(server.sent("POST /api/test")).toEqual([{ action: "energy" }, { action: "match" }]);
});

test("starting again asks first", async () => {
  const { server, panel, press } = await openWindow();
  await press(en["test.group.more"]);
  await press(en["test.reset"]);
  await press(en["confirmation.cancel"]);
  await press(en["test.reset"]);
  expect(server.sent("POST /api/test")).toEqual([]);
  await press(en["test.reset.sure"]);
  expect(server.sent("POST /api/test")).toEqual([{ action: "reset" }]);
  expect(await panel.findByRole("button", { name: en["test.reset"] })).toBeTruthy();
});

test("the reset of the whole server has its own question", async () => {
  const { server, panel, press } = await openWindow();
  await press(en["test.group.more"]);
  await press(en["test.reset"]);
  await press(en["test.world"]);
  expect(panel.queryByRole("button", { name: en["test.reset.sure"] })).toBeNull();
  expect(server.sent("POST /api/test")).toEqual([]);
  await press(en["test.world.sure"]);
  expect(server.sent("POST /api/test")).toEqual([{ action: "world" }]);
});

test("the cross and Escape close the window", async () => {
  const { button, press } = await openWindow();
  const details = button.closest("details")!;
  await press(en["popup.close"]);
  expect(details.open).toBe(false);
  expect(document.activeElement).toBe(button);
  await userEvent.click(button);
  await press(en["test.group.club"]);
  await userEvent.keyboard("{Escape}");
  expect(details.open).toBe(false);
});
