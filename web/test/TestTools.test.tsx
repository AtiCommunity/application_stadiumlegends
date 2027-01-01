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
    "POST /api/test": { status: 204 },
  });
  render(<App />);
  await userEvent.click(await screen.findByText(en["test.title"]));
  await userEvent.click(screen.getByRole("button", { name: en["test.coins"] }));
  expect(await screen.findByText("1,100")).toBeTruthy();
  expect(server.sent("POST /api/test")).toEqual([{ action: "coins" }]);
  // Ready for the next one.
  expect(screen.getByRole("button", { name: en["test.coins"] })).toBeTruthy();
});
