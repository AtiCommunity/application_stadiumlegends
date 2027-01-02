import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { SKILLS_OF, WEIGHTS } from "../../server/src/game/skills.ts";
import { POSITIONS } from "../../server/src/look.ts";
import { App } from "../src/App.tsx";
import { en } from "../src/i18n/en.ts";
import { serve, ZOE } from "./helpers/server.ts";

test.each(POSITIONS)("each skill of a %s says what it is for and what it counts", async (position) => {
  serve({ "GET /api/me": { status: 200, body: { ...ZOE, player: { ...ZOE.player, position } } } });
  history.replaceState(null, "", "/");
  render(<App />);
  for (const skill of SKILLS_OF[position]) {
    await userEvent.click(await screen.findByRole("button", { name: `${en[`skill.${skill}`]}: what it is for` }));
    const said = screen.getByRole("tooltip").textContent;
    expect(said).toContain(en[`skill.${skill}.use`]);
    expect(said).toContain(`${WEIGHTS[position][skill]}%`);
    expect(said).toContain(en[`help.talent.${position}`]);
  }
});
