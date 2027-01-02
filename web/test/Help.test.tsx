import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { Help } from "../src/Help.tsx";

const show = () => render(<><Help name="What energy is for" text={<p>Trainings use it up.</p>}><span>Energy</span></Help><button type="button">Elsewhere</button></>);
const tip = () => screen.queryByRole("tooltip")?.textContent ?? null;

test("the mouse shows it, and leaving hides it", async () => {
  show();
  const box = screen.getByText("Energy").parentElement!;
  fireEvent.pointerEnter(box, { pointerType: "mouse" });
  expect(tip()).toBe("Trainings use it up.");
  fireEvent.pointerLeave(box);
  expect(tip()).toBeNull();
});

test("a finger presses it: it stays until a press anywhere, or the Escape key", async () => {
  show();
  const button = screen.getByRole("button", { name: "What energy is for" });
  await userEvent.click(button);
  await userEvent.unhover(button);
  expect(tip()).toBe("Trainings use it up.");
  expect(button.getAttribute("aria-expanded")).toBe("true");
  await userEvent.click(screen.getByRole("button", { name: "Elsewhere" }));
  expect(tip()).toBeNull();
  act(() => button.focus());
  await userEvent.keyboard("{Enter}");
  expect(tip()).not.toBeNull();
  await userEvent.keyboard("{Escape}");
  expect(tip()).toBeNull();
});
