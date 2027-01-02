import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import type { Letters, Me } from "../../server/src/api.ts";
import { App } from "../src/App.tsx";
import { en } from "../src/i18n/en.ts";
import { PROGRESS } from "./helpers/progress.ts";
import { serve, ZOE } from "./helpers/server.ts";

beforeEach(() => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
  vi.stubGlobal("scrollTo", () => {});
});

const ok = (body: unknown) => ({ status: 200, body });
const ME: Me = { ...ZOE, account: "permanent", email: "zoe@example.org" };
const letter = (id: number, from: string, subject: string, read = false): Letters["letters"][number] => ({ id, at: "2027-01-04T12:00:00.000Z", from, subject, text: `${subject}, says ${from}`, read });
const box = (letters: Letters["letters"], blocked: string[] = []) => ok({ letters, blocked } satisfies Letters);
const progress = (letters: number) => ok({ ...PROGRESS, news: { ...PROGRESS.news, letters } });

async function open(routes: Parameters<typeof serve>[0], me = ME) {
  const server = serve({ "GET /api/me": ok(me), ...routes });
  history.replaceState(null, "", "/settings");
  render(<App />);
  await userEvent.click(await screen.findByRole("button", { name: /^Mail/ }));
  const window = within(screen.getByRole("dialog", { name: en["letters.title"] }));
  const press = async (name: string) => userEvent.click(await window.findByRole("button", { name }));
  return { server, window, press };
}

test("the tool tells how many letters wait, and opening one reads it", async () => {
  const { window, press, server } = await open({
    "GET /api/progress": [progress(1), progress(0)],
    "GET /api/letters": box([letter(2, "Ada", "Boots"), letter(1, "Bo", "Goat", true)]),
    "POST /api/letters/2/read": box([letter(2, "Ada", "Boots", true), letter(1, "Bo", "Goat", true)]),
  });
  expect(screen.getByRole("button", { name: "Mail: 1 unread", hidden: true })).toBeTruthy();
  await userEvent.click(await window.findByRole("button", { name: /Ada.*Unread:\s*Boots/ }));
  expect(window.getByText("Boots, says Ada")).toBeTruthy();
  await waitFor(() => expect(screen.getByRole("button", { name: "Mail", hidden: true })).toBeTruthy());
  await press(en["letters.answer"]);
  expect((window.getByLabelText(en["letters.to"]) as HTMLInputElement).value).toBe("Ada");
  expect((window.getByLabelText(en["letters.subject"]) as HTMLInputElement).value).toBe("Re: Boots");
  expect(server.sent("POST /api/letters/2/read")).toHaveLength(1);
});

test("a letter is thrown away, reported, or its sender blocked then allowed again", async () => {
  const one = [letter(1, "Bo", "Goat", true)];
  const { window, press, server } = await open({
    "GET /api/letters": box(one), "POST /api/reports": { status: 204 }, "POST /api/letters/1/block": box(one, ["Bo"]),
    "DELETE /api/blocked/Bo": box(one), "DELETE /api/letters/1": box([]),
  });
  await userEvent.click(await window.findByRole("button", { name: /Bo.*Goat/ }));
  await press(en["letters.report"]);
  await press(en["chat.report.confirm"]);
  expect(await window.findByText(en["report.thanks"])).toBeTruthy();
  expect(server.sent("POST /api/reports")).toEqual([{ kind: "letter", id: 1, reason: "offensive" }]);
  await press(en["letters.block"]);
  await press("Block Bo");
  await press(en["letters.unblock"]);
  await waitFor(() => expect(window.queryByText("Bo can no longer write to you.")).toBeNull());
  await press(en["letters.remove"]);
  expect(await window.findByText(en["letters.empty"])).toBeTruthy();
});

test("a letter is written, and what is wrong with it is said without losing it", async () => {
  const { window, press, server } = await open({ "GET /api/letters": box([]), "POST /api/letters": [{ status: 404, body: { error: "no_such_player" } }, { status: 204 }] });
  await press(en["letters.write"]);
  await userEvent.type(window.getByLabelText(en["letters.to"]), "Ada");
  await userEvent.type(window.getByLabelText(en["letters.subject"]), "Boots");
  await userEvent.type(window.getByLabelText(en["letters.text"]), "Give them back");
  await press(en["letters.send"]);
  expect(await window.findByText(en["error.no_such_player"])).toBeTruthy();
  await press(en["letters.send"]);
  expect(await window.findByText(en["letters.sent"])).toBeTruthy();
  expect(server.sent("POST /api/letters")[1]).toEqual({ to: "Ada", subject: "Boots", text: "Give them back" });
});

test("who has no account reads, and is invited to sign before writing", async () => {
  const { window, press } = await open({ "GET /api/letters": box([letter(1, "Bo", "Goat", true)]) }, ZOE);
  await press(en["letters.write"]);
  expect(window.getByText(en["error.guest_letter"])).toBeTruthy();
  expect(window.queryByLabelText(en["letters.text"])).toBeNull();
});
