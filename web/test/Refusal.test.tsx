import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { en } from "../src/i18n/en.ts";
import { LocaleProvider } from "../src/i18n/useLocale.tsx";
import { Refusal } from "../src/Refusal.tsx";

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
});
afterEach(() => vi.useRealTimers());

const line = () => screen.queryByRole("alert")?.textContent ?? null;
const at = (failure: "error.no_energy" | null) => <LocaleProvider><Refusal failure={failure} /></LocaleProvider>;

test("the line leaves once read, and comes back for the next refusal", () => {
  const { rerender } = render(at("error.no_energy"));
  expect(line()).toBe(en["error.no_energy"]);
  act(() => vi.advanceTimersByTime(8000));
  expect(line()).toBeNull();
  rerender(at(null));
  rerender(at("error.no_energy"));
  expect(line()).toBe(en["error.no_energy"]);
  fireEvent.click(screen.getByRole("alert"));
  expect(line()).toBeNull();
});
