import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { App } from "../src/App.tsx";
import { serve, VISITOR } from "./helpers/server.ts";

beforeEach(() => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
  serve({ "GET /api/me": { status: 200, body: VISITOR } });
});

const english = "Your career starts on the bench.";
const french = "Ta carrière commence sur le banc.";

test("switching to French translates the page and sets html lang to fr", async () => {
  render(<App />);
  expect(await screen.findByText(english)).toBeTruthy();
  expect(document.documentElement.lang).toBe("en");
  await userEvent.click(screen.getByRole("button", { name: "Français" }));
  expect(screen.getByText(french)).toBeTruthy();
  expect(document.documentElement.lang).toBe("fr");
  expect(screen.getByRole("button", { name: "Français" }).getAttribute("aria-pressed")).toBe("true");
});

test("the choice survives a reload", async () => {
  const { unmount } = render(<App />);
  await userEvent.click(screen.getByRole("button", { name: "Français" }));
  unmount();
  render(<App />);
  expect(await screen.findByText(french)).toBeTruthy();
});

test("works when local storage throws", async () => {
  const blocked = () => {
    throw new DOMException("blocked", "SecurityError");
  };
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);
  render(<App />);
  expect(await screen.findByText(english)).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: "Français" }));
  expect(screen.getByText(french)).toBeTruthy();
});

test("an unknown address shows the not-found page with a link home", () => {
  history.replaceState(null, "", "/nowhere");
  render(<App />);
  expect(screen.getByRole("heading", { name: "This page was sent off." })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Back to the pitch" }).getAttribute("href")).toBe("/");
  expect(screen.queryByText(english)).toBeNull();
  expect(document.title).toBe("This page was sent off. · Stadium Legends");
});
