import { randomBytes } from "node:crypto";
import { expect, test } from "vitest";
import { deleteStaleGuests } from "../src/accounts/accounts.ts";
import { withSchema } from "./helpers/db.ts";
import { player, startGame } from "./helpers/game.ts";

const password = randomBytes(12).toString("hex");
const other = randomBytes(12).toString("hex");
const email = "zoe@mail.example";

type Game = Awaited<ReturnType<typeof startGame>>;
type Browser = ReturnType<Game["browser"]>;

const code = (answer: { statusCode: number; body: string }) =>
  [answer.statusCode, answer.body === "" ? null : (JSON.parse(answer.body) as { error?: string }).error ?? null];

const signUp = (browser: Browser, address = email, secret = password) =>
  browser.send("POST", "/api/account/sign-up", { email: address, password: secret, locale: "en" });
const logIn = (browser: Browser, address = email, secret = password) =>
  browser.send("POST", "/api/account/login", { email: address, password: secret });
const confirm = (browser: Browser, token: string) => browser.send("POST", "/api/account/confirm", { token });

async function guest(game: Game, nickname = "Zoé", ip?: string) {
  const browser = game.browser(ip);
  expect((await browser.send("POST", "/api/player", player(nickname))).statusCode).toBe(201);
  return browser;
}

/** A guest who signed up and confirmed. */
async function member(game: Game) {
  const browser = await guest(game);
  await signUp(browser);
  expect(code(await confirm(browser, game.lastToken()))).toEqual([204, null]);
  return browser;
}

test("a guest becomes permanent once the address is confirmed, with the same player", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const zoe = await guest(game);
  expect(code(await signUp(zoe, "  Zoe@Mail.Example "))).toEqual([202, null]);
  expect(game.mails).toMatchObject([{ to: email }]);
  expect(game.mails[0]!.text).toContain("https://game.example/confirm#token=");
  expect((await zoe.send("GET", "/api/me")).json().account).toBe("guest");
  expect(code(await logIn(game.browser()))).toEqual([401, "wrong_credentials"]);

  // The link may be opened on another device.
  expect(code(await confirm(game.browser(), game.lastToken()))).toEqual([204, null]);
  expect((await zoe.send("GET", "/api/me")).json()).toMatchObject({ account: "permanent", email, player: { nickname: "Zoé" } });
  const phone = game.browser();
  expect(code(await logIn(phone, "ZOE@mail.example"))).toEqual([204, null]);
  expect((await phone.send("GET", "/api/me")).json()).toMatchObject({ account: "permanent", player: { nickname: "Zoé" } });
}));

test.each([
  ["invalid_email", "zoe", password],
  ["invalid_email", "zoe@mail", password],
  ["invalid_email", "a@b.example,zoe@mail.example", password],
  ["invalid_email", "zoe@mail.example\r\nBcc: all@mail.example", password],
  ["password_length", email, "short"],
  ["password_length", email, "x".repeat(129)],
])("sign-up refuses a wrong form: %s %j", (error, address, secret) => withSchema(async (pool) => {
  const game = await startGame(pool);
  expect(code(await signUp(await guest(game), address, secret))).toEqual([400, error]);
  expect(game.mails).toEqual([]);
}));

test("sign-up needs a player, and a permanent account does not sign up twice", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  expect(code(await signUp(game.browser()))).toEqual([401, "no_session"]);
  expect(code(await signUp(await member(game), "new@mail.example"))).toEqual([409, "already_permanent"]);
}));

test("a known address gets the same answer, and its owner a mail saying that the account exists", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  await member(game);
  const intruder = await guest(game, "Intruder");
  const answer = await signUp(intruder, email, other);
  const unknown = await signUp(intruder, "nobody@mail.example", other);
  expect([answer.statusCode, answer.body]).toEqual([unknown.statusCode, unknown.body]);
  const mail = game.mails.at(-2)!;
  expect(mail.to).toBe(email);
  expect(mail.text).not.toContain("token=");
  expect(code(await logIn(game.browser(), email, other))).toEqual([401, "wrong_credentials"]);
}));

test("two guests asked for the same address: the first confirmation wins", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const [one, two] = [await guest(game, "One"), await guest(game, "Two")];
  await signUp(one);
  const first = game.lastToken();
  await signUp(two, email, other);
  const second = game.lastToken();
  expect(code(await confirm(one, first))).toEqual([204, null]);
  expect(code(await confirm(two, second))).toEqual([410, "link_expired"]);
  expect((await two.send("GET", "/api/me")).json().account).toBe("guest");
}));

test("a link works once, and not after its time", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const zoe = await guest(game);
  await signUp(zoe);
  const late = game.lastToken();
  game.wait(1.01);
  expect(code(await confirm(zoe, late))).toEqual([410, "link_expired"]);
  await signUp(zoe);
  const token = game.lastToken();
  expect(code(await zoe.send("POST", "/api/account/reset", { token, password: other }))).toEqual([410, "link_expired"]);
  const answers = await Promise.all([confirm(zoe, token), confirm(zoe, token)]);
  expect(answers.map((answer) => answer.statusCode).toSorted()).toEqual([204, 410]);
  expect(code(await confirm(zoe, "unknown"))).toEqual([410, "link_expired"]);
}));

test("ten wrong passwords close the door for 15 minutes, for a known address as for an unknown one", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  await member(game);
  for (const address of [email, "nobody@mail.example"]) {
    const thief = game.browser("203.0.113.66");
    for (let n = 0; n < 10; n++) expect(code(await logIn(thief, address, other))).toEqual([401, "wrong_credentials"]);
    expect(code(await logIn(thief, address))).toEqual([429, "too_many_requests"]);
  }
  // Someone else's mistakes do not lock the owner out.
  expect(code(await logIn(game.browser("203.0.113.7")))).toEqual([204, null]);
  game.wait(1 / 96);
  expect(code(await logIn(game.browser("203.0.113.66")))).toEqual([204, null]);
}), 20_000);

test("an address receives at most three mails an hour", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const zoe = await guest(game);
  for (let n = 0; n < 5; n++) expect(code(await signUp(zoe))).toEqual([202, null]);
  expect(game.mails).toHaveLength(3);
  game.wait(1 / 24);
  await signUp(zoe);
  expect(game.mails).toHaveLength(4);
}));

test("a reset changes the password and ends every other session", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const old = await member(game);
  const lost = game.browser();
  const before = game.mails.length;
  expect(code(await lost.send("POST", "/api/account/forgot", { email: "nobody@mail.example", locale: "fr" }))).toEqual([202, null]);
  expect(game.mails).toHaveLength(before);
  expect(code(await lost.send("POST", "/api/account/forgot", { email, locale: "fr" }))).toEqual([202, null]);
  expect(game.mails.at(-1)!.text).toContain("https://game.example/reset#token=");
  const token = game.lastToken();
  expect(code(await lost.send("POST", "/api/account/reset", { token, password: "short" }))).toEqual([400, "password_length"]);
  expect(code(await lost.send("POST", "/api/account/reset", { token, password: other }))).toEqual([204, null]);
  expect((await lost.send("GET", "/api/me")).json().account).toBe("permanent");
  expect((await old.send("GET", "/api/me")).json().account).toBe("none");
  expect(code(await logIn(game.browser()))).toEqual([401, "wrong_credentials"]);
  expect(code(await logIn(game.browser(), email, other))).toEqual([204, null]);
}));

test("logging out ends the session on the server too", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const zoe = await member(game);
  const copy = game.browser();
  for (const [name, value] of zoe.jar) copy.jar.set(name, value);
  expect(code(await zoe.send("POST", "/api/account/logout"))).toEqual([204, null]);
  expect(zoe.jar.size).toBe(0);
  expect((await copy.send("GET", "/api/me")).json().account).toBe("none");
  expect(code(await zoe.send("POST", "/api/account/logout"))).toEqual([204, null]);
}));

test("logging in leaves the guest of this browser behind", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  await member(game);
  const browser = await guest(game, "Left behind");
  await logIn(browser);
  expect((await browser.send("GET", "/api/me")).json().player.nickname).toBe("Zoé");
  game.wait(31);
  expect(await deleteStaleGuests(pool, game.clock.now)).toBe(1);
  expect((await pool.query("SELECT nickname FROM players")).rows).toEqual([{ nickname: "Zoé" }]);
}));

test("deleting a permanent account needs the password and removes everything", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const zoe = await member(game);
  await zoe.send("POST", "/api/account/forgot", { email, locale: "en" });
  for (const body of [{}, { password: other }]) {
    expect(code(await zoe.send("DELETE", "/api/account", body))).toEqual([401, "wrong_credentials"]);
  }
  expect(code(await zoe.send("DELETE", "/api/account", { password }))).toEqual([204, null]);
  expect(zoe.jar.size).toBe(0);
  for (const table of ["accounts", "players", "sessions", "tokens"]) {
    expect((await pool.query(`SELECT 1 FROM ${table}`)).rowCount, table).toBe(0);
  }
  await guest(game, "Zoé");
}));

test("a guest deletes their account without a password", () => withSchema(async (pool) => {
  const zoe = await guest(await startGame(pool));
  expect(code(await zoe.send("DELETE", "/api/account", {}))).toEqual([204, null]);
  expect((await pool.query("SELECT 1 FROM accounts")).rowCount).toBe(0);
}));

test("without a mail server, sign-up says so and the rest works", () => withSchema(async (pool) => {
  const game = await startGame(pool, { mail: false });
  const zoe = await guest(game);
  expect(code(await signUp(zoe))).toEqual([503, "mail_unavailable"]);
  expect(code(await zoe.send("POST", "/api/account/forgot", { email, locale: "en" }))).toEqual([503, "mail_unavailable"]);
  expect((await zoe.send("GET", "/api/me")).json().account).toBe("guest");
}));

test("neither the log nor the database repeats an address, a password or a token that should stay secret", () => withSchema(async (pool) => {
  const game = await startGame(pool);
  const zoe = await guest(game);
  await signUp(zoe);
  const token = game.lastToken();
  game.breakMail(`cannot reach ${email}`);
  expect(code(await signUp(zoe))).toEqual([202, null]);
  await new Promise((resolve) => setImmediate(resolve));
  expect(game.log()).toContain("mail not sent");
  await logIn(zoe, email, other);
  for (const secret of [email, password, other, token]) expect(game.log()).not.toContain(secret);
  const { rows } = await pool.query("SELECT encode(token_hash, 'escape') AS token, password_hash FROM tokens");
  for (const secret of [password, token]) expect(JSON.stringify(rows)).not.toContain(secret);
}));
