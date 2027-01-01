import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import type { Me } from "../../server/src/api.ts";
import { App } from "../src/App.tsx";
import { en } from "../src/i18n/en.ts";
import { fr } from "../src/i18n/fr.ts";
import { serve, VISITOR, ZOE } from "./helpers/server.ts";

const EMAIL = "zoe@example.org";
const PERMANENT: Me = { ...ZOE, account: "permanent", email: EMAIL };
const PHRASE = "onze joueurs";

beforeEach(() => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
});

const me = (body: Me) => ({ status: 200, body });
const ok = { status: 204 };
const button = (name: string) => screen.findByRole("button", { name });
const press = async (name: string) => userEvent.click(await button(name));
const fill = async (label: string, text: string) => userEvent.type(await screen.findByLabelText(label), text);
const alertText = async () => (await screen.findByRole("alert")).textContent;

function open(address: string) {
  history.replaceState(null, "", address);
  render(<App />);
}

test("a guest is invited to sign up, and \"Later\" lasts for the visit", async () => {
  serve({ "GET /api/me": me(ZOE) });
  const { unmount } = render(<App />);
  expect((await screen.findByRole("link", { name: en["invite.accept"] })).getAttribute("href")).toBe("/sign-up");
  await press(en["invite.later"]);
  expect(screen.queryByText(en["invite.text"])).toBeNull();
  unmount();
  render(<App />);
  await screen.findByRole("heading", { name: "Zoé" });
  expect(screen.queryByText(en["invite.text"])).toBeNull();
});

test("a permanent player is not invited to sign up", async () => {
  serve({ "GET /api/me": me(PERMANENT) });
  open("/");
  await screen.findByRole("heading", { name: "Zoé" });
  expect(screen.queryByText(en["invite.text"])).toBeNull();
});

test("signing up sends the language of the site and does not tell whether the address is known", async () => {
  const server = serve({ "GET /api/me": me(ZOE), "POST /api/account/sign-up": { status: 202 } });
  localStorage.setItem("stadium:locale", "fr");
  open("/sign-up");
  const email = await screen.findByLabelText(fr["field.email"]);
  const password = screen.getByLabelText(fr["field.password"]);
  expect([email.getAttribute("autocomplete"), email.getAttribute("type")]).toEqual(["username", "email"]);
  expect([password.getAttribute("autocomplete"), password.getAttribute("type")]).toEqual(["new-password", "password"]);
  await userEvent.click(screen.getByLabelText(fr["field.password.show"]));
  expect(password.getAttribute("type")).toBe("text");
  await fill(fr["field.email"], EMAIL);
  await fill(fr["field.password"], PHRASE);
  await press("Signer");
  expect(await screen.findByRole("heading", { name: "Regarde tes e-mails" })).toBeTruthy();
  expect(server.sent("POST /api/account/sign-up")).toEqual([{ email: EMAIL, password: PHRASE, locale: "fr" }]);
});

test.each([
  ["invalid_email", 400, "E-mail address"],
  ["password_length", 400, "Password"],
  ["mail_unavailable", 503, null],
  ["already_permanent", 409, null],
] as const)("sign-up explains %s and keeps the fields", async (error, status, field) => {
  serve({ "GET /api/me": me(ZOE), "POST /api/account/sign-up": { status, body: { error } } });
  open("/sign-up");
  await fill("E-mail address", EMAIL);
  await fill("Password", "short");
  await press("Sign");
  expect(await alertText()).toBe(en[`error.${error}`]);
  expect(screen.getByLabelText<HTMLInputElement>("E-mail address").value).toBe(EMAIL);
  for (const label of ["E-mail address", "Password"]) {
    expect(screen.getByLabelText(label).getAttribute("aria-invalid"), label).toBe(String(label === field));
  }
});

test("the creation screen leads to the login, which shows the player", async () => {
  const server = serve({ "GET /api/me": [me(VISITOR), me(PERMANENT)], "POST /api/account/login": ok });
  open("/");
  await userEvent.click(await screen.findByRole("link", { name: en["create.login"] }));
  expect((await screen.findByLabelText("Password")).getAttribute("autocomplete")).toBe("current-password");
  await fill("E-mail address", EMAIL);
  await fill("Password", PHRASE);
  await press("Log in");
  expect(await screen.findByRole("heading", { name: "Zoé" })).toBeTruthy();
  expect(location.pathname).toBe("/");
  expect(server.sent("POST /api/account/login")).toEqual([{ email: EMAIL, password: PHRASE }]);
});

test("logging in where a guest plays first asks to leave that player behind", async () => {
  const server = serve({ "GET /api/me": me(ZOE), "POST /api/account/login": { status: 401, body: { error: "wrong_credentials" } } });
  open("/login");
  await fill("E-mail address", EMAIL);
  await fill("Password", PHRASE);
  await press("Log in");
  const warning = await screen.findByRole("group", { name: en["leave.title"] });
  expect(warning.textContent).toContain("Zoé");
  expect(document.activeElement).toBe(warning);
  expect(server.sent("POST /api/account/login")).toEqual([]);
  await userEvent.click(within(warning).getByRole("button", { name: en["confirmation.cancel"] }));
  expect(screen.queryByRole("group", { name: en["leave.title"] })).toBeNull();
  await press("Log in");
  await press(en["leave.confirm"]);
  expect(await alertText()).toBe(en["error.wrong_credentials"]);
  expect(server.sent("POST /api/account/login")).toHaveLength(1);
});

test("a forgotten password gives the same answer for every address", async () => {
  const server = serve({ "GET /api/me": me(VISITOR), "POST /api/account/forgot": { status: 202 } });
  open("/forgot");
  await fill("E-mail address", EMAIL);
  await press("Send me a link");
  expect(await screen.findByText(en["forgot.sent"])).toBeTruthy();
  expect(server.sent("POST /api/account/forgot")).toEqual([{ email: EMAIL, locale: "en" }]);
});

test("opening a confirmation link sends nothing until the button is pressed", async () => {
  const server = serve({ "GET /api/me": [me(ZOE), me(PERMANENT)], "POST /api/account/confirm": ok });
  open("/confirm#token=abc");
  const sign = await button("Confirm my address");
  expect(server.sent("POST /api/account/confirm")).toEqual([]);
  await userEvent.click(sign);
  expect(await screen.findByRole("heading", { name: en["confirm.done"] })).toBeTruthy();
  expect(server.sent("POST /api/account/confirm")).toEqual([{ token: "abc" }]);
  expect(location.hash).toBe("");
});

test("a link confirmed on another device leads to the login", async () => {
  serve({ "GET /api/me": me(VISITOR), "POST /api/account/confirm": ok });
  open("/confirm#token=abc");
  await press("Confirm my address");
  expect((await screen.findByRole("link", { name: en["login.title"] })).getAttribute("href")).toBe("/login");
});

test.each([
  ["a guest", ZOE, en["signUp.title"], "/sign-up"],
  ["a visitor", VISITOR, en["login.title"], "/login"],
])("an expired confirmation link offers %s a way on", async (_who, body, name, href) => {
  serve({ "GET /api/me": me(body), "POST /api/account/confirm": { status: 410, body: { error: "link_expired" } } });
  open("/confirm#token=abc");
  await press("Confirm my address");
  expect(await alertText()).toBe(en["error.link_expired"]);
  expect(screen.getByRole("link", { name }).getAttribute("href")).toBe(href);
});

test("a new password logs the player in", async () => {
  const server = serve({ "GET /api/me": [me(VISITOR), me(PERMANENT)], "POST /api/account/reset": ok });
  open("/reset#token=abc");
  await fill("New password", PHRASE);
  await press("Change my password");
  expect(await screen.findByRole("heading", { name: "Zoé" })).toBeTruthy();
  expect(server.sent("POST /api/account/reset")).toEqual([{ token: "abc", password: PHRASE }]);
  expect(location.hash).toBe("");
});

test("an expired reset link offers a new one", async () => {
  serve({ "GET /api/me": me(VISITOR), "POST /api/account/reset": { status: 410, body: { error: "link_expired" } } });
  open("/reset#token=abc");
  await fill("New password", PHRASE);
  await press("Change my password");
  expect(await alertText()).toBe(en["error.link_expired"]);
  expect(screen.getByRole("link", { name: en["forgot.title"] }).getAttribute("href")).toBe("/forgot");
});

test("a guest's reset warns before the player is replaced", async () => {
  const server = serve({ "GET /api/me": me(ZOE), "POST /api/account/reset": ok });
  open("/reset#token=abc");
  await fill("New password", PHRASE);
  await press("Change my password");
  expect((await screen.findByRole("group", { name: en["leave.title"] })).textContent).toContain("Zoé");
  expect(server.sent("POST /api/account/reset")).toEqual([]);
});

test("a guest who logs out is warned that the player is lost", async () => {
  const server = serve({ "GET /api/me": [me(ZOE), me(VISITOR)], "POST /api/account/logout": ok });
  open("/settings");
  await press("Log out");
  expect((await screen.findByRole("group", { name: en["logout.title"] })).textContent).toContain("Zoé");
  expect(server.sent("POST /api/account/logout")).toEqual([]);
  await press(en["logout.confirm"]);
  expect(await screen.findByLabelText("Nickname")).toBeTruthy();
  expect(location.pathname).toBe("/");
});

test("a permanent player sees the address and logs out at once", async () => {
  const server = serve({ "GET /api/me": [me(PERMANENT), me(VISITOR)], "POST /api/account/logout": ok });
  open("/settings");
  expect(await screen.findByText(new RegExp(EMAIL))).toBeTruthy();
  await press("Log out");
  await screen.findByLabelText("Nickname");
  expect(server.sent("POST /api/account/logout")).toHaveLength(1);
});

test("deleting a permanent account needs a second confirmation and the password", async () => {
  const server = serve({
    "GET /api/me": [me(PERMANENT), me(VISITOR)],
    "DELETE /api/account": [{ status: 401, body: { error: "wrong_credentials" } }, ok],
  });
  open("/settings");
  await press("Delete my account");
  expect(server.sent("DELETE /api/account")).toEqual([]);
  await fill("Password", PHRASE);
  await press(en["delete.confirm"]);
  expect(await alertText()).toBe(en["error.wrong_credentials"]);
  await press(en["delete.confirm"]);
  await screen.findByLabelText("Nickname");
  expect(server.sent("DELETE /api/account")).toEqual([{ password: PHRASE }, { password: PHRASE }]);
});

test("a guest deletes the account without a password", async () => {
  const server = serve({ "GET /api/me": [me(ZOE), me(VISITOR)], "DELETE /api/account": ok });
  open("/settings");
  await press("Delete my account");
  expect(screen.queryByLabelText("Password")).toBeNull();
  await press(en["delete.confirm"]);
  await screen.findByLabelText("Nickname");
  expect(server.sent("DELETE /api/account")).toEqual([{}]);
});
