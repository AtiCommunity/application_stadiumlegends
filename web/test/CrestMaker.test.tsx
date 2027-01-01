import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, test } from "vitest";
import { COLOURS, isCrest, SYMBOLS, type CrestDesign } from "../../server/src/content/clubs.ts";
import { CrestMaker } from "../src/clubs/CrestMaker.tsx";
import { en, type MessageKey } from "../src/i18n/en.ts";
import { LocaleProvider } from "../src/i18n/useLocale.tsx";

function show() {
  let current: CrestDesign = { shape: 0, colours: 0, symbol: SYMBOLS[0]! };
  function Maker() {
    const [design, setDesign] = useState(current);
    current = design;
    return <CrestMaker design={design} onChange={setDesign} />;
  }
  render(<LocaleProvider><Maker /></LocaleProvider>);
  return () => current;
}

test.each([["Shape", 4], ["Colours", COLOURS.length], ["Symbol", SYMBOLS.length]])("the arrows of %s go round in circles, through valid crests", async (part, count) => {
  const user = userEvent.setup();
  const design = show();
  const first = design();
  const seen = new Set<string>();
  for (let step = 0; step < count; step++) {
    await user.click(screen.getByRole("button", { name: `Next: ${part}` }));
    expect(isCrest(design())).toBe(true);
    seen.add(JSON.stringify(design()));
  }
  expect(seen.size).toBe(count);
  expect(design()).toEqual(first);
  await user.click(screen.getByRole("button", { name: `Previous: ${part}` }));
  expect(isCrest(design())).toBe(true);
  expect(design()).not.toEqual(first);
});

test("the keyboard turns a part, and the symbol is named", async () => {
  const user = userEvent.setup();
  const design = show();
  screen.getByRole("button", { name: "Next: Symbol" }).focus();
  await user.keyboard("{Enter}");
  expect(design().symbol).toBe(SYMBOLS[1]);
  screen.getByText(en[`symbol.${SYMBOLS[1]}` as MessageKey]);
});
