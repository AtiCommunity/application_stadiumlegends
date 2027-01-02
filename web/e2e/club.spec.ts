import { expect, test } from "@playwright/test";
import type { ClubCard } from "../../server/src/api.ts";
import { card, joined, SQUIRRELS, visited } from "../test/helpers/clubs.ts";
import { PROGRESS } from "../test/helpers/progress.ts";
import { serveProgress } from "./progress.ts";

test.use({ locale: "fr-FR" });

const look = { skin: 0, head: 0, eyes: 0, nose: 0, mouth: 0, ears: 0, hair: 0, hairColor: 0, facialHair: 0 };
const LONG: ClubCard = { ...SQUIRRELS, name: "W".repeat(24), members: 18, open: false };
const WIDE = "W".repeat(20);
const crowd = Array.from({ length: 18 }, (_, n) => ({
  id: n + 1, number: n + 1, nickname: n === 9 ? WIDE : `${WIDE.slice(2)}${n + 10}`, position: "goalkeeper" as const, talent: 9999,
  role: n === 0 ? "president" as const : n < 3 ? "captain" as const : "member" as const, active: n % 4 > 0,
}));

const asPresident = joined(LONG, "president", { people: crowd });
const DESK = {
  ...asPresident,
  inside: {
    ...asPresident.inside!,
    coins: 99_999_999,
    stars: 9999,
    formation: "4-5-1" as const,
    levels: { stadium: 100, coach: 40, manager: 100 },
    tactic: "counter" as const,
    lineup: asPresident.inside!.lineup.map((_, place) => ({ id: place + 8, wished: place > 5, strength: 999 })),
    requests: [{ id: 90, nickname: WIDE, position: "goalkeeper" as const, talent: 9999 }],
    movements: [{ nickname: WIDE, currency: "coins" as const, amount: 1_000_000, reason: "donation" as const, at: "2027-01-04T12:00:00.000Z" }],
  },
};

for (const width of [320, 390, 768, 1280]) {
  test(`clubs are searched, visited, founded and left in ${width} px`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.setViewportSize({ width, height: 700 });
    const player = { nickname: WIDE, position: "forward", look, nationality: "FR", number: 9, passingStyle: "mixed", tacklingStyle: "normal", outfit: {}, club: card("odd-socks") };
    await page.route("**/api/me", (route) => route.fulfill({ json: { player, account: "permanent", email: "zoe@example.org" } }));
    await serveProgress(page, PROGRESS);
    const gameRun = ["odd-socks", "cheese", "submarine", "parachute", "nap", "mud", "snail", "kite", "iron"].map((game, n) => card(game, n + 1));
    await page.route(/\/api\/clubs(\?.*)?$/, (route) => (route.request().method() === "POST"
      ? route.fulfill({ status: 201, json: DESK })
      : route.fulfill({ json: { clubs: [LONG, { ...LONG, id: 51, open: true }], gameRun } })));
    await page.route("**/api/clubs/1", (route) => route.fulfill({ json: visited(card("odd-socks"), { you: { role: "member", hired: true } }) }));
    await page.route("**/api/clubs/50", (route) => route.fulfill({ json: DESK }));
    await page.route("**/api/clubs/*/messages", (route) => route.fulfill({ json: { messages: [] } }));
    const fits = async (state: string) =>
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), state).toBeLessThanOrEqual(0);

    await page.goto("/");
    await fits("home");
    await page.getByRole("navigation").getByRole("link", { name: "Club" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Étoile des Chaussettes Orphelines");
    await fits("one's club");
    await page.getByRole("link", { name: "Trouver un autre club" }).click();
    await expect(page.getByRole("link", { name: LONG.name! })).toHaveCount(2);
    await fits("search");
    await page.getByRole("link", { name: "Fonder un club" }).click();
    await page.getByRole("textbox").fill(LONG.name!);
    await fits("foundation");
    await page.getByRole("button", { name: "Couper le ruban" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(LONG.name!);
    await fits("the desk");
    const folder = (name: RegExp) => page.locator(".folders").getByRole("button", { name }).click();
    for (const [spot, name] of [[/^Le stade/, "the stadium"], [/^Le directeur/, "the director"], [/tirelire/, "the piggy bank"], [/Bocal/, "the jar of stars"]] as const) {
      await page.locator(".ground").getByRole("button", { name: spot }).click();
      await fits(name);
      if (name === "the piggy bank") await expect(page.getByRole("region", { name: "Journal du club" })).toContainText(WIDE);
      await page.keyboard.press("Escape");
    }
    await page.locator(".ground").getByRole("button", { name: "Composition" }).click();
    await page.getByRole("button", { name: "Changer la composition" }).click();
    await fits("the line-up");
    await page.getByRole("button", { name: "Annuler", exact: true }).click();
    await page.getByRole("button", { name: "Fermer" }).click();
    await page.locator(".ground").getByRole("button", { name: "Maillot" }).click();
    for (let press = 0; press < 4; press++) await page.getByRole("button", { name: "Suivant : Motif" }).click();
    await fits("the shirt");
    await page.getByRole("button", { name: "Fermer" }).click();
    if (width < 768) await folder(/^Effectif/);
    await page.getByRole("button", { name: "Gérer" }).nth(8).click();
    await page.getByRole("button", { name: "Céder le club" }).click();
    await fits("the members");
    if (width < 768) await folder(/^Actions/);
    await fits("the actions");
    await page.getByRole("button", { name: "Écusson, mot et vestiaire" }).click();
    await fits("the crest");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Quitter le club" }).click();
    await expect(page.getByRole("dialog", { name: "Vider ton casier ?" })).toBeVisible();
    await fits("a full club");
    expect(errors).toEqual([]);
  });
}
