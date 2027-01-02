import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { App } from "../src/App.tsx";
import { en } from "../src/i18n/en.ts";
import { LOOK, serve, VISITOR, ZOE } from "./helpers/server.ts";

beforeEach(() => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
});

const CHANGE = "PATCH /api/player";

test("a guest who comes back lands on the home screen", async () => {
  serve({ "GET /api/me": { status: 200, body: ZOE } });
  render(<App />);
  expect(await screen.findByRole("heading", { name: "Zoé" })).toBeTruthy();
  expect(screen.getByRole("img", { name: "Zoé" })).toBeTruthy();
  expect(screen.getByText("Forward")).toBeTruthy();
  expect(screen.queryByLabelText("Nickname")).toBeNull();
});

test("an unreachable server is explained, and trying again works", async () => {
  serve({ "GET /api/me": ["unreachable", { status: 200, body: ZOE }] });
  render(<App />);
  expect(await screen.findByText(en["error.unreachable"])).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByRole("heading", { name: "Zoé" })).toBeTruthy();
});

test("the dressing room changes look and position, then goes back home", async () => {
  const look = { ...LOOK, hair: 1 };
  const server = serve({
    "GET /api/me": { status: 200, body: ZOE },
    [CHANGE]: { status: 200, body: { ...ZOE.player, look, position: "defender" } },
  });
  render(<App />);
  await userEvent.click(await screen.findByRole("link", { name: "Dressing room" }));
  await userEvent.click(await screen.findByRole("link", { name: "Looks" }));
  expect(location.pathname).toBe("/look");
  await userEvent.click(screen.getByRole("button", { name: "Next: Hair" }));
  await userEvent.click(screen.getByRole("radio", { name: /Defender/ }));
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("Defender")).toBeTruthy();
  expect(location.pathname).toBe("/");
  expect(server.sent(CHANGE)).toEqual([{ look, position: "defender", nationality: "FR" }]);
});

test("a player from before nationalities is asked for one, and nothing is chosen for them", async () => {
  const server = serve({
    "GET /api/me": { status: 200, body: { ...ZOE, player: { ...ZOE.player, nationality: null } } },
    [CHANGE]: [{ status: 200, body: { ...ZOE.player, nationality: null } }, { status: 200, body: { ...ZOE.player, nationality: "SN" } }],
  });
  render(<App />);
  const ask = async () => userEvent.click(await screen.findByRole("link", { name: en["nationality.choose"] }));
  await ask();
  await userEvent.click(await screen.findByRole("button", { name: "Save" }));
  await ask();
  await userEvent.selectOptions(await screen.findByRole("combobox", { name: en["nationality.label"] }), "Senegal");
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("Senegal")).toBeTruthy();
  expect(server.sent(CHANGE)).toEqual([{ look: LOOK, position: "forward" }, { look: LOOK, position: "forward", nationality: "SN" }]);
});

test("a failed change keeps the new look on screen", async () => {
  serve({ "GET /api/me": { status: 200, body: ZOE }, [CHANGE]: "unreachable" });
  history.replaceState(null, "", "/look");
  render(<App />);
  await userEvent.click(await screen.findByRole("button", { name: "Next: Hair" }));
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  expect((await screen.findByRole("alert")).textContent).toBe(en["error.unreachable"]);
  expect(screen.getByText("2 / 10")).toBeTruthy();
});

test("the back button of the browser leaves the dressing room", async () => {
  serve({ "GET /api/me": { status: 200, body: ZOE } });
  render(<App />);
  await userEvent.click(await screen.findByRole("link", { name: "Dressing room" }));
  history.back();
  expect(await screen.findByRole("link", { name: "Dressing room" })).toBeTruthy();
});

test("without a player, the dressing room is the creation screen", async () => {
  serve({ "GET /api/me": { status: 200, body: VISITOR } });
  history.replaceState(null, "", "/look");
  render(<App />);
  expect(await screen.findByLabelText("Nickname")).toBeTruthy();
});
