import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Chat, Me } from "../../server/src/api.ts";
import { App } from "../src/App.tsx";
import { en } from "../src/i18n/en.ts";
import { joined, SQUIRRELS, visited } from "./helpers/clubs.ts";
import { PROGRESS } from "./helpers/progress.ts";
import { serve, ZOE } from "./helpers/server.ts";

beforeEach(() => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
});
afterEach(() => {
  vi.useRealTimers();
});

const ok = (body: unknown) => ({ status: 200, body });
const ME: Me = { account: "permanent", email: "zoe@example.org", player: { ...ZOE.player!, club: SQUIRRELS } };
const message = (id: number, nickname: string, text: string, removable = nickname === "Zoé"): Chat["messages"][number] =>
  ({ id, at: "2027-01-04T12:00:00.000Z", nickname, text, yours: nickname === "Zoé", removable });
const chat = (...messages: Chat["messages"]) => ok({ messages });
const PATH = "/api/clubs/50/messages";

async function open(routes: Parameters<typeof serve>[0]) {
  const server = serve({ "GET /api/me": ok(ME), "GET /api/clubs/50": ok(joined(SQUIRRELS)), ...routes });
  history.replaceState(null, "", "/club");
  render(<App />);
  return { server, window: within(await screen.findByRole("region", { name: en["chat.title"] })) };
}

test("a member reads the chat and writes in it", async () => {
  const { server, window } = await open({
    [`GET ${PATH}`]: chat(message(1, "Ada", "Who took my boots?")),
    [`POST ${PATH}`]: chat(message(1, "Ada", "Who took my boots?"), message(2, "Zoé", "The goat")),
  });
  await window.findByText("Who took my boots?");
  const field = window.getByRole("textbox", { name: en["chat.label"] }) as HTMLInputElement;
  await userEvent.type(field, "The goat{Enter}");
  await window.findByText("The goat");
  expect(server.sent(`POST ${PATH}`)).toEqual([{ text: "The goat" }]);
  expect(field.value).toBe("");
  // Nothing to say, nothing to send.
  await userEvent.type(field, "  {Enter}");
  expect(server.sent(`POST ${PATH}`)).toHaveLength(1);
});

test("a refused message is explained, and stays to be written again", async () => {
  const { window } = await open({ [`GET ${PATH}`]: chat(), [`POST ${PATH}`]: { status: 400, body: { error: "message_refused" } } });
  await window.findByText(en["chat.empty"]);
  const field = window.getByRole("textbox") as HTMLInputElement;
  await userEvent.type(field, "Rude{Enter}");
  expect((await window.findByRole("alert")).textContent).toBe(en["error.message_refused"]);
  expect(field.value).toBe("Rude");
});

test("only what may be removed has a button, which asks first", async () => {
  const { server, window } = await open({
    [`GET ${PATH}`]: chat(message(1, "Ada", "Mine"), message(2, "Zoé", "Oops")),
    [`DELETE ${PATH}/2`]: chat(message(1, "Ada", "Mine")),
  });
  await window.findByText("Oops");
  const buttons = window.getAllByRole("button", { name: en["chat.remove"] });
  expect(buttons).toHaveLength(1);
  await userEvent.click(buttons[0]!);
  expect(server.sent(`DELETE ${PATH}/2`)).toHaveLength(0);
  await userEvent.click(window.getByRole("button", { name: en["chat.remove.confirm"] }));
  await waitFor(() => expect(window.queryByText("Oops")).toBeNull());
  window.getByText("Mine");
});

test("someone else's message is reported, one's own is not", async () => {
  const { server, window } = await open({ [`GET ${PATH}`]: chat(message(1, "Ada", "Rude"), message(2, "Zoé", "Oh")), "POST /api/reports": { status: 204 } });
  await window.findByText("Rude");
  const buttons = window.getAllByRole("button", { name: en["chat.report"] });
  expect(buttons).toHaveLength(1);
  await userEvent.click(buttons[0]!);
  expect(server.sent("POST /api/reports")).toEqual([]);
  await userEvent.click(window.getByRole("button", { name: en["chat.report.confirm"] }));
  expect((await window.findByRole("status")).textContent).toBe(en["report.thanks"]);
  expect(server.sent("POST /api/reports")).toEqual([{ kind: "message", id: 1, reason: "offensive" }]);
});

test("new messages arrive by themselves, and a lost connection keeps those already there", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const { window } = await open({ [`GET ${PATH}`]: [chat(message(1, "Ada", "First")), chat(message(1, "Ada", "First"), message(2, "Ada", "Second")), "unreachable"] });
  await window.findByText("First");
  await act(() => vi.advanceTimersByTimeAsync(5000));
  window.getByText("Second");
  await act(() => vi.advanceTimersByTimeAsync(5000));
  window.getByText("Second");
});

test("someone who is no longer a member sees the club as it is now", async () => {
  const server = serve({ "GET /api/me": ok(ME), "GET /api/clubs/50": ok(joined(SQUIRRELS)), [`GET ${PATH}`]: { status: 404, body: { error: "not_found" } } });
  history.replaceState(null, "", "/club");
  render(<App />);
  await waitFor(() => expect(server.sent("GET /api/clubs/50").length).toBeGreaterThan(1));
});

test("visitors have no chat", async () => {
  serve({ "GET /api/me": ok(ZOE), "GET /api/clubs/50": ok(visited(SQUIRRELS)) });
  history.replaceState(null, "", "/clubs/50");
  render(<App />);
  await screen.findByRole("heading", { level: 1, name: "Squirrel Rovers" });
  expect(screen.queryByRole("region", { name: en["chat.title"] })).toBeNull();
});

test("the mark of a new message goes once it is read", async () => {
  const server = serve({
    "GET /api/me": ok(ME), "GET /api/clubs/50": ok(joined(SQUIRRELS)), [`GET ${PATH}`]: chat(message(1, "Ada", "Boo")),
    "GET /api/progress": [ok({ ...PROGRESS, news: { chat: true, requests: false, letters: 0 } }), ok(PROGRESS)],
  });
  history.replaceState(null, "", "/club");
  render(<App />);
  await screen.findByText("Boo");
  expect(await screen.findByRole("button", { name: en["chat.open"] })).toBeTruthy();
  expect(screen.queryByRole("button", { name: en["chat.unread"] })).toBeNull();
  expect(server.sent("GET /api/progress").length).toBe(2);
});
