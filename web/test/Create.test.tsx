import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { LOOK_OPTIONS } from "../../server/src/look.ts";
import { App } from "../src/App.tsx";
import { en } from "../src/i18n/en.ts";
import { serve, VISITOR, ZOE } from "./helpers/server.ts";

beforeEach(() => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
  // The first random look is the first choice of every feature.
  vi.spyOn(Math, "random").mockReturnValue(0);
});

const CREATE = "POST /api/player";
const nickname = () => screen.findByLabelText<HTMLInputElement>("Nickname");
const button = (name: string) => screen.getByRole("button", { name });
const drawing = () => screen.getByRole("img", { name: en["create.drawing"] }).innerHTML.replace(/_r_\w+?_/g, "");

test("a visitor draws a player, names it and signs with a club", async () => {
  const server = serve({ "GET /api/me": { status: 200, body: VISITOR }, [CREATE]: { status: 201, body: ZOE.player } });
  render(<App />);
  await userEvent.type(await nickname(), "Zoé");
  await userEvent.click(button("Next: Nose"));
  await userEvent.click(screen.getByRole("radio", { name: /Goalkeeper/ }));
  await userEvent.click(button("Walk onto the pitch"));
  expect(await screen.findByRole("heading", { name: /^Zoé/ })).toBeTruthy();
  expect(server.sent(CREATE)).toEqual([{ nickname: "Zoé", position: "goalkeeper", look: { ...ZOE.player!.look, nose: 1 }, nationality: "US" }]);
});

test("what the chosen position is about comes with its five skills", async () => {
  serve({ "GET /api/me": { status: 200, body: VISITOR } });
  render(<App />);
  await nickname();
  const about = (name: string) => within(screen.getByRole("region", { name }));
  expect(about("Forward").getAllByRole("listitem")).toHaveLength(5);
  expect(about("Forward").getByText(en["skill.heading.use"])).toBeTruthy();
  await userEvent.click(screen.getByRole("radio", { name: /Goalkeeper/ }));
  expect(about("Goalkeeper").getByText(en["position.goalkeeper.line"])).toBeTruthy();
  expect(about("Goalkeeper").getByText(en["skill.reflexes.use"])).toBeTruthy();
});

test("the country of the browser's language is a first guess, to change", async () => {
  const server = serve({ "GET /api/me": { status: 200, body: VISITOR }, [CREATE]: { status: 201, body: ZOE.player } });
  render(<App />);
  await userEvent.type(await nickname(), "Zoé");
  const choice = screen.getByRole<HTMLSelectElement>("combobox", { name: "Nationality" });
  expect(choice.selectedOptions[0]!.textContent).toBe("United States");
  await userEvent.selectOptions(choice, "Senegal");
  await userEvent.click(button("Walk onto the pitch"));
  await screen.findByRole("heading", { name: /^Zoé/ });
  expect(server.sent(CREATE)).toMatchObject([{ nationality: "SN" }]);
});

test("the logo is the title of the first screen", async () => {
  serve({ "GET /api/me": { status: 200, body: VISITOR } });
  render(<App />);
  expect(await screen.findByRole("heading", { level: 1, name: "Stadium Legends" })).toBeTruthy();
});

test("the arrows redraw the player and go round in circles", async () => {
  serve({ "GET /api/me": { status: 200, body: VISITOR } });
  render(<App />);
  await nickname();
  const first = drawing();
  await userEvent.click(button("Previous: Nose"));
  expect(drawing()).not.toBe(first);
  expect(screen.getByText(`${LOOK_OPTIONS.nose} / ${LOOK_OPTIONS.nose}`)).toBeTruthy();
  await userEvent.click(button("Next: Nose"));
  expect(drawing()).toBe(first);
});

test("one button, \"Surprise me\", changes the face and keeps the nickname", async () => {
  serve({ "GET /api/me": { status: 200, body: VISITOR } });
  render(<App />);
  await userEvent.type(await nickname(), "Zoé");
  const first = drawing();
  vi.mocked(Math.random).mockReturnValue(0.5);
  await userEvent.click(button("Surprise me"));
  expect(drawing()).not.toBe(first);
  expect((await nickname()).value).toBe("Zoé");
});

test.each([
  [400, "nickname_length", en["error.nickname_length"]],
  [400, "nickname_characters", en["error.nickname_characters"]],
  [400, "nickname_refused", en["error.nickname_refused"]],
  [409, "nickname_taken", en["error.nickname_taken"]],
  [429, "too_many_requests", en["error.too_many_requests"]],
  [500, "internal", en["error.internal"]],
  [502, undefined, en["error.internal"]],
])("a %i %s is explained next to the nickname, which stays", async (status, error, text) => {
  serve({ "GET /api/me": { status: 200, body: VISITOR }, [CREATE]: { status, body: error && { error } } });
  render(<App />);
  await userEvent.type(await nickname(), "Zoé");
  await userEvent.click(button("Walk onto the pitch"));
  expect((await screen.findByRole("alert")).textContent).toBe(text);
  const input = await nickname();
  expect(input.value).toBe("Zoé");
  expect(document.getElementById(input.getAttribute("aria-describedby")!)!.textContent).toContain(text);
});

test("a double tap creates one player", async () => {
  const server = serve({ "GET /api/me": { status: 200, body: VISITOR }, [CREATE]: { status: 201, body: ZOE.player } });
  render(<App />);
  await userEvent.type(await nickname(), "Zoé");
  await userEvent.dblClick(button("Walk onto the pitch"));
  await screen.findByRole("heading", { name: /^Zoé/ });
  expect(server.sent(CREATE)).toHaveLength(1);
});

test("an unreachable server loses nothing: the same button tries again", async () => {
  serve({ "GET /api/me": { status: 200, body: VISITOR }, [CREATE]: ["unreachable", { status: 201, body: ZOE.player }] });
  render(<App />);
  await userEvent.type(await nickname(), "Zoé");
  await userEvent.click(button("Walk onto the pitch"));
  expect((await screen.findByRole("alert")).textContent).toBe(en["error.unreachable"]);
  await userEvent.click(button("Walk onto the pitch"));
  expect(await screen.findByRole("heading", { name: /^Zoé/ })).toBeTruthy();
});

test("a browser that already has a player shows it instead of a second creation", async () => {
  serve({
    "GET /api/me": [{ status: 200, body: VISITOR }, { status: 200, body: ZOE }],
    [CREATE]: { status: 409, body: { error: "player_exists" } },
  });
  render(<App />);
  await userEvent.type(await nickname(), "Other");
  await userEvent.click(button("Walk onto the pitch"));
  expect(await screen.findByRole("heading", { name: /^Zoé/ })).toBeTruthy();
});
