import { expect, test } from "vitest";
import { ACTIONS, type Moment, type Report } from "../../server/src/game/match.ts";
import { SETTINGS } from "../../server/src/game/settings.ts";
import { en } from "../src/i18n/en.ts";
import { fr } from "../src/i18n/fr.ts";
import { momentText } from "../src/matches/commentary.ts";

const { lines, special } = SETTINGS.match;
const names = { players: Array.from({ length: 11 }, (_, index) => ({ name: `Player ${index}` })) };

test("whatever the engine tells has a text in each language, and no text is left untold", () => {
  const told = new Set<string>();
  const text = (moment: Partial<Moment>) => {
    for (const messages of [en, fr]) {
      const said = momentText((key) => {
        told.add(key);
        return (messages as Record<string, string>)[key]!;
      }, { minute: 1, side: "home", actor: 0, rival: 1, action: "goal", line: 0, ...moment }, { home: names, away: names });
      expect(said, JSON.stringify(moment)).toContain("{");
    }
  };
  for (const action of ACTIONS) {
    for (let line = 0; line < lines; line++) text({ action, line });
    for (const report of Object.keys(special) as Report[]) for (let line = 0; line < special[report][action]; line++) text({ action, line, report });
  }
  const written = Object.keys(en).filter((key) => new RegExp(`^match\\.(${[...ACTIONS, ...Object.keys(special)].join("|")})\\..*\\d$`).test(key));
  expect(written.toSorted()).toEqual([...told].toSorted());
});
