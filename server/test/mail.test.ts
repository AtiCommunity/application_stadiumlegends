import { expect, test } from "vitest";
import { MESSAGES } from "../src/mail/messages.ts";

const link = "https://game.example/confirm#token=abc";

test.each(Object.keys(MESSAGES.en) as (keyof typeof MESSAGES.en)[])("the %s mail exists in both languages", (kind) => {
  const [en, fr] = [MESSAGES.en[kind](link), MESSAGES.fr[kind](link)];
  expect(en.subject).not.toBe(fr.subject);
  expect(en.text).not.toBe(fr.text);
  for (const mail of [en, fr]) {
    expect(mail.subject).toMatch(/^[^\n]{5,80}$/);
    expect(mail.text).toContain(link);
  }
});
