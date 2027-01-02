import { expect, test } from "vitest";
import { checkMessage } from "../src/accounts/message.ts";

test.each([
  ["  Who took\n\tmy   boots? ", "Who took my boots?"],
  ["Je passe à 20 h, l'arbitre aussi !", "Je passe à 20 h, l'arbitre aussi !"],
  // A family of three is one picture, held together by invisible characters.
  ["👨‍👩‍👧 au stade", "👨‍👩‍👧 au stade"],
  // Text that runs backwards would mix with the one around it.
  ["left\u202Eright", "leftright"],
])("%j is kept as %j", (raw, text) => {
  expect(checkMessage(raw)).toEqual({ text });
});

test("accents piled up on a letter would cover the lines above: three stay", () => {
  expect(checkMessage(`x${"\u0301".repeat(50)}y`)).toEqual({ text: `x${"\u0301".repeat(3)}y` });
});

test.each(["fuck", "what a b1tch", "PUTAIN !!!", "fu\u200Bck", "salooope", "ces connards,là"])("%j is refused", (raw) => {
  expect(checkMessage(raw)).toBe("refused");
});

test.each(["thanks for the support", "ask the admin", "he was a moderator", "bite the ball", "as sholes in a net", "Essex derby"])("%j is fine between team mates", (raw) => {
  expect(checkMessage(raw)).toEqual({ text: raw });
});
