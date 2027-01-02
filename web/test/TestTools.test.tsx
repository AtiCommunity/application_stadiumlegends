import { render, screen } from "@testing-library/react";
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
  expect(screen.queryByText(en["test.title"])).toBeNull();
});

test("a shortcut is sent, then the screen shows the new progress", async () => {
  const server = serve({
    "GET /api/me": ok({ ...ZOE, testMode: true }),
    "GET /api/progress": [ok(PROGRESS), ok({ ...PROGRESS, coins: 1100 })],
    "POST /api/test/gain": { status: 204 },
  });
  render(<App />);
  await userEvent.click(await screen.findByText(en["test.title"]));
  await userEvent.click(screen.getByRole("button", { name: "+1,000 Coins" }));
  expect(await screen.findByText("1,100")).toBeTruthy();
  expect(server.sent("POST /api/test/gain")).toEqual([{ gain: "coins", amount: 1000 }]);
  // The menu stays open, ready for the next one.
  expect(screen.getByText(en["test.title"]).closest("details")!.open).toBe(true);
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
  await userEvent.click(await screen.findByText(en["test.title"]));
  // The other shortcuts need a player.
  expect(screen.queryByRole("button", { name: "+1,000 Coins" })).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: en["test.mail"] }));
  expect(await screen.findByText(en["error.no_mail"])).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: en["test.mail"] }));
  expect(await screen.findByRole("heading", { name: en["reset.title"] })).toBeTruthy();
  expect(location.hash).toBe("#token=abc");
});
