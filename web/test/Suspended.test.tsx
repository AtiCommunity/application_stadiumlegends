import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import type { Me } from "../../server/src/api.ts";
import { App } from "../src/App.tsx";
import { en } from "../src/i18n/en.ts";
import { PROGRESS } from "./helpers/progress.ts";
import { serve, VISITOR, ZOE } from "./helpers/server.ts";

beforeEach(() => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
});

const ok = (body: unknown) => ({ status: 200, body });
const PERMANENT: Me = { ...ZOE, account: "permanent", email: "zoe@example.org" };
const SUSPENDED: Me = { ...PERMANENT, suspendedUntil: "2027-02-03T12:00:00.000Z" };
const title = () => screen.findByRole("heading", { level: 1, name: en["suspended.title"] });

test.each(["/", "/shop", "/rankings"])("a suspended player sees until when instead of %s", async (path) => {
  serve({ "GET /api/me": ok(SUSPENDED) });
  history.replaceState(null, "", path);
  render(<App />);
  await title();
  expect(screen.getByText(/February 3, 2027/)).toBeTruthy();
  expect(screen.queryByRole("navigation")).toBeNull();
});

test("they can delete their account", async () => {
  const server = serve({ "GET /api/me": [ok(SUSPENDED), ok(VISITOR)], "DELETE /api/account": { status: 204 } });
  history.replaceState(null, "", "/");
  render(<App />);
  await title();
  await userEvent.click(screen.getByRole("button", { name: en["settings.delete"] }));
  await userEvent.type(screen.getByLabelText(en["field.password"]), "onze joueurs");
  await userEvent.click(screen.getByRole("button", { name: en["delete.confirm"] }));
  await screen.findByLabelText(en["create.nickname"]);
  expect(server.sent("DELETE /api/account")).toEqual([{ password: "onze joueurs" }]);
});

test("a tab that was already open learns it with the next action", async () => {
  serve({
    "GET /api/me": [ok(PERMANENT), ok(SUSPENDED)],
    "GET /api/progress": [ok(PROGRESS), { status: 403, body: { error: "suspended" } }],
    "POST /api/jobs": { status: 403, body: { error: "suspended" } },
  });
  history.replaceState(null, "", "/jobs");
  render(<App />);
  await userEvent.click(await screen.findByRole("button", { name: en["training.work"] }));
  await title();
});
