import { render, screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import type { LegalDetails } from "../../server/src/api.ts";
import { SETTINGS } from "../../server/src/game/settings.ts";
import { App } from "../src/App.tsx";
import { en } from "../src/i18n/en.ts";
import { serve, VISITOR, ZOE } from "./helpers/server.ts";

const DETAILS: LegalDetails = {
  host: "Example Hosting, 1 Example Street", publisher: "Someone", contact: "hello@game.example", source: "https://code.example/game",
};

beforeEach(() => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
});

function open(address: string, me = VISITOR, legal: Parameters<typeof serve>[0][string] = { status: 200, body: DETAILS }) {
  history.replaceState(null, "", address);
  serve({ "GET /api/me": { status: 200, body: me }, "GET /api/legal": legal });
  render(<App />);
}

const addressOf = (name: string) => screen.getByRole("link", { name }).getAttribute("href");

test("the legal notice names the host and the publisher, and links to the source code, without an account", async () => {
  open("/legal");
  await screen.findByText(DETAILS.host!);
  screen.getByRole("heading", { level: 1, name: en["legal.title"] });
  screen.getByText(DETAILS.publisher!);
  expect(addressOf(DETAILS.contact!)).toBe(`mailto:${DETAILS.contact}`);
  expect(addressOf(DETAILS.source)).toBe(DETAILS.source);
});

test("without a publisher, the notice says that the host knows who it is", async () => {
  open("/legal", VISITOR, { status: 200, body: { ...DETAILS, publisher: null } });
  await screen.findByText(en["legal.publisher.hidden"]);
});

test("what nobody filled in is said, never left blank", async () => {
  open("/legal", VISITOR, { status: 200, body: { ...DETAILS, host: null, contact: null } });
  expect(await screen.findAllByText(en["legal.missing"])).toHaveLength(2);
});

test("a server that does not answer does not hide the rest of the page", async () => {
  open("/privacy", VISITOR, "unreachable");
  await screen.findByText(en["legal.unavailable"]);
  screen.getByRole("heading", { level: 1, name: en["privacy.title"] });
  screen.getByText(en["privacy.rights.text"]);
});

test("the privacy page shows the durations that the server applies", async () => {
  open("/privacy");
  await screen.findByText(DETAILS.publisher!);
  const { kept, match, moderation, club } = SETTINGS;
  const text = document.querySelector("main")!.textContent!;
  for (const duration of [`${kept.guestDays} days without a visit`, `${kept.sessionDays} days`, `${kept.linkHours} hours`, `${match.daysKept} days`, `its members read: ${club.chat.daysKept} days`, `then ${moderation.keptDays} days`, `${moderation.logDays} days`, `${kept.limitMinutes} minutes`]) {
    expect(text).toContain(duration);
  }
  expect(text).not.toMatch(/\{\w+\}/);
});

test.each([["/", VISITOR], ["/sign-up", ZOE], ["/settings", ZOE], ["/login", VISITOR]])("%s links to both pages", async (address, me) => {
  open(address, me);
  expect((await screen.findByRole("link", { name: en["legal.title"] })).getAttribute("href")).toBe("/legal");
  expect(addressOf(en["privacy.title"])).toBe("/privacy");
});
