import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import type { Me, Progress, Shop, ShopAnswer } from "../../server/src/api.ts";
import { SLOTS, type Outfit, type Slot } from "../../server/src/game/gear.ts";
import { App } from "../src/App.tsx";
import { en } from "../src/i18n/en.ts";
import { PROGRESS, SHOP } from "./helpers/progress.ts";
import { serve, ZOE } from "./helpers/server.ts";

beforeEach(() => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
  vi.stubGlobal("scrollTo", () => {});
});

const ok = (body: unknown) => ({ status: 200, body });
const answer = (shop: Partial<Shop>, progress: Partial<Progress> = {}) =>
  ok({ shop: { ...SHOP, ...shop }, progress: { ...PROGRESS, ...progress } } satisfies ShopAnswer);
const dressed = (outfit: Outfit): Me => ({ ...ZOE, player: { ...ZOE.player!, outfit } });
const RICH = ok({ ...PROGRESS, coins: 1000 });

async function open(path: string, routes: Parameters<typeof serve>[0] = {}) {
  const server = serve({ "GET /api/me": ok(ZOE), ...routes });
  history.replaceState(null, "", path);
  render(<App />);
  await screen.findByRole("heading", { level: 1 });
  return server;
}

/** Takes an item from the shelf, or a food from the menu, and answers its sheet. */
const card = async (name: string) => {
  await userEvent.click((await screen.findAllByRole("button", { name })).find((button) => button.hasAttribute("aria-pressed"))!);
  return screen.getByRole("region", { name });
};
const press = async (within_: HTMLElement, name: RegExp | string) => userEvent.click(within(within_).getByRole("button", { name }));
/** What the sheet says is in this place. */
const place = (slot: Slot) => document.querySelectorAll(".player-sheet .slots li")[SLOTS.indexOf(slot)]!.firstElementChild!.getAttribute("aria-label");
const sentTo = (server: Awaited<ReturnType<typeof open>>) => server.calls.filter((call) => call.route.startsWith("POST")).map((call) => call.route);

/** What stands on the shelves. */
const goods = () => screen.getByRole("list", { name: "Shop" }).querySelectorAll("li > button");

test("an item shows its drawing, its line, its price, its bonus and what the talent gains", async () => {
  await open("/shop");
  const bag = await card(en["item.bin-bag"]);
  expect(screen.getByRole("button", { name: en["item.bin-bag"] }).querySelector("svg")).toBeTruthy();
  expect(bag.textContent).toContain(en["item.bin-bag.line"]);
  expect(bag.textContent).toContain("+2 Stamina");
  expect(bag.textContent).toMatch(/150 coins/);
  // Stamina counts for 20% of a forward: 2 points are worth 2 x 20 / 20.
  expect(bag.textContent).toContain("Talent +2");
  expect(goods()).toHaveLength(8);
});

test("the talent is compared with what is worn in the same place", async () => {
  await open("/shop", { "GET /api/me": ok(dressed({ shirt: "chainmail" })), "GET /api/shop": ok({ ...SHOP, owned: [{ item: "chainmail", worn: true }] }) });
  expect((await card(en["item.bin-bag"])).textContent).toMatch(/Talent −\d/);
});

test("what is too expensive says how much is missing, and cannot be bought", async () => {
  const server = await open("/shop");
  const bag = await card(en["item.bin-bag"]);
  expect(within(bag).getByText("50 coins short")).toBeTruthy();
  await press(bag, /^Buy/);
  expect(sentTo(server)).toEqual([]);
});

test("trying on changes the sheet, neither the drawing nor the server", async () => {
  const server = await open("/shop");
  const bag = await card(en["item.bin-bag"]);
  const before = place("shirt");
  // Looking at it is enough to ring its place.
  const sheet = within(screen.getByRole("region", { name: "Your player" }));
  expect(sheet.getByRole("button", { name: /^Shirt/ }).closest("li")!.className).toBe("looked");
  const looks = () => screen.getByRole("img", { name: "Zoé" }).innerHTML;
  const drawing = looks();
  await press(bag, /^Try on/);
  expect(place("shirt")).not.toBe(before);
  expect(looks()).toBe(drawing);
  // The bag gives two points of stamina: an arrow says it next to the bar.
  const stamina = () => screen.getByRole("region", { name: "Your player" }).querySelector(".bars li:last-child")!.textContent;
  expect(stamina()).toBe("Stamina ▲ +212");
  await press(await card(en["item.flippers"]), /^Try on/);
  expect(stamina()).toBe("Stamina ▲ +414");
  const again = await card(en["item.bin-bag"]);
  expect(within(again).getByRole("button", { name: /^Try on/ }).getAttribute("aria-pressed")).toBe("true");
  await press(again, /^Try on/);
  expect(place("shirt")).toBe(before);
  // The bag is still looked at, and the flippers are still on.
  expect(stamina()).toBe("Stamina ▲ +414");
  expect(sentTo(server)).toEqual([]);
});

test("what is bought is worn at once, instead of what was tried on", async () => {
  const server = await open("/shop", {
    "GET /api/progress": RICH,
    "POST /api/shop/buy": answer({ items: SHOP.items.map((item) => (item === "bin-bag" ? null : item)), owned: [{ item: "bin-bag", worn: true }] }, { coins: 850, talent: 52 }),
  });
  await press(await card(en["item.pyjama-top"]), /^Try on/);
  const bag = await card(en["item.bin-bag"]);
  await press(bag, /^Buy/);
  // Its place on the shelf is empty, and nothing takes the place of its bubble: a second press would buy something else.
  expect(await screen.findByText(en["shop.sold"])).toBeTruthy();
  expect(screen.queryByRole("region", { name: en["item.bin-bag"] })).toBeNull();
  expect(screen.queryByRole("button", { name: /^Buy/ })).toBeNull();
  expect(place("shirt")).toContain(en["item.bin-bag"]);
  expect(screen.getByText("52")).toBeTruthy();
  expect(sentTo(server)).toEqual(["POST /api/shop/buy"]);
  // The player keeps the clothes on the other screens.
  await userEvent.click(screen.getByRole("link", { name: en["tab.home"] }));
  expect(place("shirt")).toContain(en["item.bin-bag"]);
});

test("what an item is shows under the mouse, and with its buttons once pressed", async () => {
  await open("/shop");
  // One mouse, which leaves an item when it goes to another.
  const user = userEvent.setup();
  const bag = await screen.findByRole("button", { name: en["item.bin-bag"] });
  const bubble = () => document.querySelector<HTMLElement>(".bubble");
  expect(bubble()).toBeNull();
  await user.hover(bag);
  expect(bubble()!.textContent).toContain(en["item.bin-bag.line"]);
  expect(bubble()!.hasAttribute("inert")).toBe(true);
  expect(screen.getByRole("region", { name: "Your player" }).textContent).toContain("▲ +2");
  await user.unhover(bag);
  expect(bubble()).toBeNull();
  expect(screen.getByRole("region", { name: "Your player" }).textContent).not.toContain("▲");
  // Pressed, it stays while the mouse goes over the others.
  await user.click(bag);
  expect(bubble()!.hasAttribute("inert")).toBe(false);
  await user.hover(screen.getByRole("button", { name: en["item.flippers"] }));
  expect(bubble()!.textContent).toContain(en["item.bin-bag.line"]);
  await user.keyboard("{Escape}");
  expect(bubble()!.textContent).toContain(en["item.flippers.line"]);
  await user.click(bag);
  await user.click(screen.getByRole("heading", { level: 1 }));
  expect(bubble()).toBeNull();
});

test("a refusal is explained, and the shop shown again as it is now", async () => {
  const server = await open("/shop", {
    "GET /api/progress": RICH,
    "GET /api/shop": [ok(SHOP), ok({ ...SHOP, items: ["tutu"] })],
    "POST /api/shop/buy": { status: 409, body: { error: "not_for_sale" } },
  });
  await press(await card(en["item.bin-bag"]), /^Buy/);
  expect((await screen.findByRole("alert")).textContent).toBe(en["error.not_for_sale"]);
  await card(en["item.tutu"]);
  expect(server.sent("GET /api/shop")).toHaveLength(2);
});

test("a shop out of reach can be asked again", async () => {
  await open("/shop", { "GET /api/shop": ["unreachable", ok(SHOP)] });
  await userEvent.click(await screen.findByRole("button", { name: en["error.retry"] }));
  await card(en["item.bin-bag"]);
});

test("a star brings other items, without one the button does nothing", async () => {
  const server = await open("/shop", {
    "GET /api/progress": ok({ ...PROGRESS, stars: 1 }),
    "POST /api/shop/renew": answer({ items: ["tutu"] }, { stars: 0 }),
  });
  await card(en["item.bin-bag"]);
  await userEvent.click(screen.getByRole("button", { name: en["shop.renew.price"] }));
  await card(en["item.tutu"]);
  expect(screen.queryByRole("button", { name: en["item.bin-bag"] })).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: en["shop.renew.price"] }));
  expect(sentTo(server)).toEqual(["POST /api/shop/renew"]);
});

test("the first renewal of the day is free, even without a star", async () => {
  const server = await open("/shop", {
    "GET /api/progress": ok({ ...PROGRESS, stars: 0 }),
    "GET /api/shop": ok({ ...SHOP, freeRenewal: true }),
    "POST /api/shop/renew": answer({ items: ["tutu"] }, { stars: 0 }),
  });
  await userEvent.click(await screen.findByRole("button", { name: en["shop.renew.free"] }));
  await card(en["item.tutu"]);
  expect(screen.getByRole("button", { name: en["shop.renew.price"] }).getAttribute("aria-disabled")).toBe("true");
  expect(sentTo(server)).toEqual(["POST /api/shop/renew"]);
});

test("the new items arrive by themselves on a page left open", async () => {
  await open("/shop", { "GET /api/shop": [ok({ ...SHOP, renewsAt: PROGRESS.now }), ok({ ...SHOP, items: ["tutu"] })] });
  await screen.findByRole("button", { name: en["item.tutu"] });
});

test("a new popularity level brings its items to a page left open", async () => {
  const job = { kind: "job", job: "mole-negotiator", coins: 27, startedAt: PROGRESS.now, endsAt: PROGRESS.now, gains: null } as const;
  const famous = ok({ ...PROGRESS, popularity: { level: 2, points: 50, next: 110 } });
  await open("/shop", {
    "GET /api/progress": ok({ ...PROGRESS, activity: job }), "POST /api/progress/visit": ok({ ...PROGRESS, activity: job }), "POST /api/progress/settle": famous,
    "GET /api/shop": [ok(SHOP), ok({ ...SHOP, items: ["tutu"] })],
  });
  await screen.findByRole("button", { name: en["item.tutu"] });
});

test("nothing left to sell, and an item this page does not know yet", async () => {
  await open("/shop", { "GET /api/shop": ok({ ...SHOP, items: ["from-the-future"] }) });
  expect(await screen.findByText(en["shop.empty"])).toBeTruthy();
});

test("a dish gives points for good, and the next one costs more", async () => {
  const server = await open("/snacks", { "GET /api/progress": RICH, "POST /api/shop/eat": answer({ eaten: { shooting: 1 }, snacks: { ...SHOP.snacks, items: SHOP.snacks.items.map((id) => (id === "cold-chips" ? null : id)) } }, { coins: 940 }) });
  const chips = await card(en["food.cold-chips"]);
  expect(chips.textContent).toContain("+1 Shooting");
  expect(chips.textContent).toContain("60 coins");
  // Looking at a dish shows next to the bar what it would give.
  expect(screen.getByRole("region", { name: "Your player" }).querySelector(".bars")!.textContent).toContain("▲ +1");
  await press(chips, en["food.eat"]);
  // Nothing takes the place of the sheet: a second press would buy something else.
  await waitFor(() => expect(screen.queryByRole("region", { name: en["food.cold-chips"] })).toBeNull());
  expect(screen.getAllByText(en["shop.sold"])).toHaveLength(1);
  expect(screen.queryByRole("button", { name: en["food.eat"] })).toBeNull();
  expect(server.sent("POST /api/shop/eat")).toEqual([{ food: "cold-chips" }]);
});

test("the drinks under way are shown, and replacing one of the same kind asks first", async () => {
  const until = "2027-01-05T12:00:00.000Z";
  const server = await open("/snacks", {
    "GET /api/shop": ok({ ...SHOP, drinks: [{ id: "triple-coffee", until }] }),
    "POST /api/shop/eat": answer({ drinks: [{ id: "shaken-soda", until }] }),
  });
  const soda = await card(en["food.shaken-soda"]);
  expect(soda.textContent).toContain("+10% Shooting");
  expect(screen.getByText(new RegExp(`^${en["food.triple-coffee"]}: `))).toBeTruthy();
  await press(soda, en["food.drink"]);
  expect(screen.getByRole("group", { name: en["food.replace"] }).textContent).toContain(en["food.triple-coffee"]);
  await userEvent.click(screen.getByRole("button", { name: en["confirmation.cancel"] }));
  expect(sentTo(server)).toEqual([]);
  // Another kind goes along with it.
  await press(await card(en["food.turbo-syrup"]), en["food.drink"]);
  await waitFor(() => expect(sentTo(server)).toEqual(["POST /api/shop/eat"]));
});

test("a star brings another menu", async () => {
  const snacks = { ...SHOP.snacks, items: ["hose-water"] };
  const server = await open("/snacks", { "GET /api/progress": ok({ ...PROGRESS, stars: 1 }), "POST /api/shop/renew": answer({ snacks }, { stars: 0 }) });
  await card(en["food.cold-chips"]);
  await userEvent.click(screen.getByRole("button", { name: en["shop.renew.price"] }));
  await card(en["food.hose-water"]);
  expect(server.sent("POST /api/shop/renew")).toEqual([{ counter: "snacks" }]);
});

test("an empty wardrobe leads to the shop", async () => {
  await open("/wardrobe");
  expect(await screen.findByText(en["wardrobe.empty"])).toBeTruthy();
  await userEvent.click(screen.getByRole("link", { name: en["wardrobe.shop"] }));
  await card(en["item.bin-bag"]);
});

test("the wardrobe puts items on and takes them off", async () => {
  const owned = (worn: boolean) => ({ owned: [{ item: "flippers", worn }] });
  const server = await open("/wardrobe", {
    "GET /api/shop": ok({ ...SHOP, ...owned(false) }),
    "POST /api/shop/wear": [answer(owned(true)), answer(owned(false))],
  });
  const before = place("boots");
  const flippers = await card(en["item.flippers"]);
  await press(flippers, /^Wear/);
  await userEvent.click(await within(flippers).findByRole("button", { name: /^Take off/ }));
  await within(flippers).findByRole("button", { name: /^Wear/ });
  expect(place("boots")).toBe(before);
  expect(server.sent("POST /api/shop/wear")).toEqual([{ item: "flippers", worn: true }, { item: "flippers", worn: false }]);
});

test("selling a worn item asks first", async () => {
  const server = await open("/wardrobe", {
    "GET /api/me": ok(dressed({ shirt: "bin-bag" })),
    "GET /api/shop": ok({ ...SHOP, owned: [{ item: "bin-bag", worn: true }, { item: "flippers", worn: false }] }),
    "POST /api/shop/sell": answer({ owned: [] }, { coins: 145 }),
  });
  const bag = await card(en["item.bin-bag"]);
  await press(bag, /^Sell.*45/);
  expect(sentTo(server)).toEqual([]);
  await userEvent.click(screen.getByRole("button", { name: en["wardrobe.undress"] }));
  await screen.findByText(en["wardrobe.empty"]);
  expect(server.sent("POST /api/shop/sell")).toEqual([{ item: "bin-bag" }]);
});

test.each([true, false])("selling a legendary item asks first, and says what it takes to get it back (worn: %s)", async (worn) => {
  const server = await open("/wardrobe", {
    "GET /api/me": ok(dressed(worn ? { head: "wire-halo" } : {})),
    "GET /api/shop": ok({ ...SHOP, owned: [{ item: "wire-halo", worn }] }),
    "POST /api/shop/sell": answer({ owned: [] }, { coins: 175 }),
  });
  const halo = await card(en["item.wire-halo"]);
  await press(halo, "Sell for 75");
  expect(screen.getByText(/8 stars/)).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: en["confirmation.cancel"] }));
  expect(sentTo(server)).toEqual([]);
  await press(halo, "Sell for 75");
  await userEvent.click(screen.getByRole("button", { name: en["legendary.sell.yes"] }));
  await screen.findByText(en["wardrobe.empty"]);
  expect(server.sent("POST /api/shop/sell")).toEqual([{ item: "wire-halo" }]);
});

test("a legendary item says that it improves everything, and grows with its owner", async () => {
  await open("/wardrobe", { "GET /api/shop": ok({ ...SHOP, owned: [{ item: "wire-halo+30", worn: false }] }) });
  const halo = await card(en["item.wire-halo"]);
  expect(halo.textContent).toContain(en["legendary.grows"]);
  expect(halo.textContent).toMatch(/\+\d+ to every skill/);
});

test("pressing the player in the locker opens their looks, and back returns to the locker", async () => {
  await open("/snacks");
  const window_ = within(await locker());
  await press(window_.getByRole("region", { name: "Your player" }), en["wardrobe.change"]);
  const looks = screen.getByRole("dialog", { name: en["wardrobe.looks"] });
  expect(within(looks).getByRole("button", { name: en["look.save"] })).toBeTruthy();
  await press(looks, `← ${en.back}`);
  await press(screen.getByRole("dialog", { name: en["look.title"] }), `← ${en.back}`);
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(location.pathname).toBe("/snacks");
});

test("the shop is not left by pressing the player", async () => {
  await open("/shop");
  expect(screen.queryByRole("button", { name: en["wardrobe.change"] })).toBeNull();
});

/** Opens the locker above the shop. */
const locker = async () => {
  await userEvent.click(screen.getByRole("button", { name: en["look.title"] }));
  return screen.getByRole("dialog", { name: en["look.title"] });
};

test("the locker opens above the shop, which stays as it was", async () => {
  const owned = (worn: boolean) => ({ owned: [{ item: "flippers", worn }] });
  const server = await open("/shop", { "GET /api/shop": ok({ ...SHOP, ...owned(false) }), "POST /api/shop/wear": answer(owned(true)) });
  const bag = await card(en["item.bin-bag"]);
  await press(bag, /^Try on/);
  const shirt = place("shirt");
  const boots = place("boots");
  const open_ = await locker();
  await press(within(open_).getByRole("region", { name: en["item.flippers"] }), /^Wear/);
  expect(await within(open_).findByRole("button", { name: /^Take off/ })).toBeTruthy();
  await press(open_, `← ${en.back}`);
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(location.pathname).toBe("/shop");
  // Worn in the shop too, and what was tried on in another place is still on.
  expect(place("boots")).not.toBe(boots);
  expect(place("shirt")).toBe(shirt);
  expect(screen.getByRole("region", { name: en["item.bin-bag"] })).toBe(bag);
  expect(server.sent("POST /api/shop/wear")).toEqual([{ item: "flippers", worn: true }]);
  expect(server.sent("GET /api/shop")).toHaveLength(1);
});

test("what is put on in the locker replaces what was tried on", async () => {
  const owned = (worn: boolean) => ({ owned: [{ item: "chainmail", worn }] });
  await open("/shop", { "GET /api/shop": ok({ ...SHOP, ...owned(false) }), "POST /api/shop/wear": answer(owned(true)) });
  const bag = await card(en["item.bin-bag"]);
  await press(bag, /^Try on/);
  await press(await locker(), /^Wear/);
  await waitFor(() => expect(within(bag).getByRole("button", { name: /^Try on/, hidden: true }).getAttribute("aria-pressed")).toBe("false"));
});

test("an empty locker, and a refusal shown where it happened", async () => {
  await open("/shop", {
    "GET /api/shop": [ok({ ...SHOP, owned: [{ item: "flippers", worn: false }] }), ok(SHOP)],
    "POST /api/shop/sell": { status: 409, body: { error: "not_owned" } },
  });
  await card(en["item.bin-bag"]);
  const open_ = await locker();
  await press(open_, /^Sell/);
  expect(await within(open_).findByRole("alert")).toBeTruthy();
  expect(screen.getAllByRole("alert")).toHaveLength(1);
  expect(await within(open_).findByText(en["wardrobe.empty"])).toBeTruthy();
});

const HALO = { ...SHOP, items: ["bin-bag", "wire-halo", "flippers"] };

test("a legendary item stands among the others, and is bought with stars after a second question", async () => {
  const server = await open("/shop", {
    "GET /api/shop": ok(HALO),
    "GET /api/progress": ok({ ...PROGRESS, stars: 9 }),
    "POST /api/shop/buy": answer({ items: ["bin-bag", null, "flippers"], owned: [{ item: "wire-halo", worn: true }] }, { stars: 1 }),
  });
  const halo = await card(en["item.wire-halo"]);
  expect(goods()).toHaveLength(3);
  expect(halo.textContent).toContain("Costs 8 stars");
  await press(halo, /^Buy/);
  await userEvent.click(within(halo).getByRole("button", { name: en["confirmation.cancel"] }));
  expect(sentTo(server)).toEqual([]);
  await press(halo, /^Buy/);
  await press(halo, "Give 8 stars");
  expect(await screen.findByText(en["shop.sold"])).toBeTruthy();
  expect(server.sent("POST /api/shop/buy")).toEqual([{ item: "wire-halo" }]);
});

test("a legendary item can be tried on without the stars, and says what is missing", async () => {
  await open("/shop", { "GET /api/shop": ok(HALO), "GET /api/progress": ok({ ...PROGRESS, stars: 7 }) });
  const halo = await card(en["item.wire-halo"]);
  expect(within(halo).getByText("1 star short")).toBeTruthy();
  const before = place("head");
  await press(halo, /^Try/);
  expect(place("head")).not.toBe(before);
});

test("an item that came back better says so, with its new bonus", async () => {
  await open("/shop", { "GET /api/shop": ok({ ...SHOP, items: SHOP.items.with(0, "bin-bag+1") }) });
  const bag = await card("Bin bag in bronze +1");
  expect(bag.textContent).toContain(en["finish.bronze.shirt"]);
  expect(bag.textContent).toContain("+25 Stamina");
});

test("a dish that came back better says so, with its points", async () => {
  await open("/snacks", { "GET /api/shop": ok({ ...SHOP, snacks: { ...SHOP.snacks, items: ["volcano-curry+2"] } }) });
  const curry = await card("Volcano curry in silver +2");
  expect(curry.textContent).toContain(en["finish.silver.dish.finishing"]);
  expect(curry.textContent).toContain("+14 ");
  expect(document.querySelector(".shelves .item-drawing")).toBeTruthy();
});

test("the shop grows more serious with the popularity of its customer", async () => {
  const setting = async (level: number) => {
    await open("/shop", { "GET /api/progress": ok({ ...PROGRESS, popularity: { level, points: 0, next: 110 } }) });
    await waitFor(() => expect(document.querySelector("svg.scenery")).toBeTruthy());
    // The ids of the paints change from one drawing to the next.
    const html = document.querySelector("svg.scenery")!.innerHTML.replace(/_r_\w+_/g, "");
    cleanup();
    return html;
  };
  const market = await setting(1);
  expect(await setting(4)).toBe(market);
  expect(await setting(20)).not.toBe(market);
  expect(await setting(300)).toBe(await setting(20));
});

test("so does the snack bar", async () => {
  const cook = async (level: number) => {
    await open("/snacks", { "GET /api/progress": ok({ ...PROGRESS, popularity: { level, points: 0, next: 110 } }) });
    await waitFor(() => expect(document.querySelector("svg.scenery")).toBeTruthy());
    const html = [".scenery", ".portrait"].map((drawn) => document.querySelector(`svg${drawn}`)!.innerHTML.replace(/_r_\w+_/g, ""));
    cleanup();
    return html;
  };
  const [van, first] = await cook(1);
  const [restaurant, chef] = await cook(20);
  expect(restaurant).not.toBe(van);
  expect(chef).not.toBe(first);
});
