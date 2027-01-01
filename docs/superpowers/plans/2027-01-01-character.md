# Character Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A visitor draws their own player in the chosen style, plays at once as a guest, and can make the account permanent with an e-mail address and a password.

**Architecture:** The drawing is a React component made of SVG layers, driven by a small `Look` object whose allowed values are shared with the server. The server owns accounts, sessions and players in PostgreSQL, and only stores choices, never drawings. Accounts live in `server/src/accounts/`, without any game rule.

**Tech Stack:** the foundation's, plus `@fastify/cookie`, `@fastify/rate-limit` (reference versions) and `nodemailer` (latest).

**Spec:** `docs/superpowers/specs/2027-01-01-stadium-legends-design.md`, build order step 2.

**Style reference:** chosen by Antoine, "comic, big head": 2000s comic ink of varying width, cel shading, saturated colours, deadpan grotesque faces, huge head on a small body. Every shape is drawn for this game; nothing is traced from Soccer Star.

## Global Constraints

- Code, comments, branches, commits, PRs and docs in English. Player-facing text in English and French, jokes written for each language.
- One branch and one draft PR per task, opened with the first commit, into `main`. Never merge without Antoine's explicit agreement.
- No inline script, no `style` attribute and no `data:` address, in the SVG drawings either: colours are SVG attributes or classes.
- Readable from 320 px wide, no horizontal scrolling, everything usable with a keyboard.
- No password, token or e-mail address in logs, errors or test files. Tests build their passwords at run time (`randomBytes`).
- "Now" always comes from `deps.now()`.
- Migrations: `002_accounts.sql` (Task 2), `003_sign_up.sql` (Task 4). Check open PRs for the next free number first.

## Decisions made here (Claude's calls)

- **Looks**: skin 6 tones, head 6 shapes, eyes 6, nose 6, mouth 6, ears 4, hair 10 (bald included), facial hair 8 (none included), plus a hair colour (8). No gender to pick: every option goes with every other.
- **Nickname**: 3 to 20 characters among Latin letters with accents, digits, space, `-`, `_` and `'`. Two nicknames that differ only by case, accents or separators are the same one.
- **Permanent** means: the address is confirmed by the link received. Until then the account stays a guest and nothing is lost. An address belongs to nobody before its confirmation, so nobody can block someone else's.
- **Same answer** whether an address is known or not, for sign-up, login and reset.
- Passwords: 10 to 128 characters, hashed with `scrypt` (N=2^16, r=8, p=2), parameters stored with the hash.
- Session: 32 random bytes in an `HttpOnly`, `SameSite=Lax` cookie, `Secure` outside localhost; only its SHA-256 is stored. It ends 90 days after the last visit.
- Without mail settings, the server starts with a warning and guests play normally; sign-up answers 503 `mail_unavailable`.

## Left for later steps

Skills, talent and gear (step 3; the drawing already has one layer per slot), hiring by a first club and its friendly match (steps 4 and 5), report button, admin commands and legal pages (step 8).

## Review Focus

1. Two people pick the same nickname at the same second: one gets it, the other gets a clear message, never a 500 (Task 2).
2. A double tap on "Create", or the same guest creating twice: a single player (Task 2).
3. A saved look whose option no longer exists: the first option is drawn instead of a crash (Task 1).
4. Logging in on a device where a guest already plays: the screen warns before leaving that player behind (Task 5).
5. A mail link opened twice, late, or by a mail scanner: a scanner consumes nothing, and the player gets a translated explanation (Tasks 4 and 5).

## Files

| File | Responsibility |
|---|---|
| `server/src/look.ts` | `Look`, `Position`, their allowed values. No import, shared with the site |
| `web/src/character/` | The drawing: ink helpers, one file per layer family, `Character.tsx` |
| `server/src/accounts/nickname.ts`, `refused-words.ts` | Nickname rules |
| `server/src/accounts/sessions.ts`, `accounts.ts`, `password.ts`, `tokens.ts` | Sessions, guests, sign-up, login, reset, deletion |
| `server/src/routes/player.ts`, `account.ts` | HTTP routes |
| `server/src/mail/mailer.ts`, `messages.ts` | Sending, texts in both languages |
| `web/src/session/` | API client and current player |
| `web/src/views/` | `Create`, `Home`, `Appearance`, `SignUp`, `Login`, `Reset`, `Confirm`, `Settings` |

---

### Task 1: The drawn character

Branch `feat/character-drawing`, PR title `feat(web): draw the character`.

**Files:**
- Create: `server/src/look.ts`, `web/src/character/{Character,ink,head,face,hair,body}.tsx`
- Modify: `Dockerfile` (copy `look.ts` in `web-build`)
- Test: `server/test/look.test.ts`, `web/test/Character.test.tsx`

**Interfaces:**
- Produces:
  - `LOOK_OPTIONS = { skin: 6, head: 6, eyes: 6, nose: 6, mouth: 6, ears: 4, hair: 10, hairColor: 8, facialHair: 8 } as const`
  - `type Look = Record<keyof typeof LOOK_OPTIONS, number>` (0 to count - 1)
  - `isLook(value: unknown): value is Look`, `randomLook(random: () => number): Look`
  - `POSITIONS = ["goalkeeper", "defender", "midfielder", "forward"] as const`, `type Position`
  - `Character({ look, label }: { look: Look; label: string })`: one `<svg role="img">`

- [ ] **Step 1:** Write the failing tests.

```ts
test("isLook refuses a missing key, an unknown key, a decimal, a text and an out of range value");
test("randomLook stays in range for random() = 0 and 0.9999");
test.each(everyOption)("%s %i draws without error and differs from the option before it"); // compares the markup
test("an unknown option falls back to the first one");   // look.nose = 99 draws like nose = 0
test("the drawing has one layer per gear slot");         // data-layer: head, shirt, shorts, socks, boots, gloves, accessory
test("the markup has no style attribute and no data: address");
test("two characters on one page share no id");          // useId for gradients and clips
```

- [ ] **Step 2:** Run `npm test`. Expected: FAIL, modules not found.
- [ ] **Step 3:** Implement. Start from the approved drawing (project file `style/draw-comic-styles.cjs`, function `E`), without the scenery. Day one outfit: muddy blue shirt number 13, white shorts and socks, worn boots, no head item, gloves or accessory.
- [ ] **Step 4:** Run `npm test && npm run typecheck`. Expected: PASS.
- [ ] **Step 5:** Render a contact sheet with every option and 12 random players at 320 px and desktop size, look at it, fix what reads badly, and share it with Antoine on the PR's thread.
- [ ] **Step 6:** Commit, push, mark the PR ready when CI is green.

### Task 2: Guests and players on the server

Branch `feat/guest-accounts`, PR title `feat(server): add guest accounts and players`.

**Files:**
- Create: `server/src/db/migrations/002_accounts.sql`, `server/src/accounts/{nickname,refused-words,sessions,accounts}.ts`, `server/src/routes/player.ts`
- Modify: `server/src/app.ts`, `server/src/api.ts`, `server/src/main.ts`
- Test: `server/test/nickname.test.ts`, `server/test/player.db.test.ts`, `server/test/sessions.db.test.ts`

**Interfaces:**
- Consumes: `isLook`, `Look`, `Position`
- Produces:
  - Tables `accounts (id, created_at, last_seen_at, locale)`, `sessions (token_hash, account_id, created_at, last_seen_at)`, `players (account_id primary key, nickname, nickname_key unique, position, look jsonb, created_at)`, all deleted with the account
  - `checkNickname(raw: string): { nickname: string; key: string } | "length" | "characters" | "refused"`
  - `createSession(client, accountId, now): Promise<string>`, `readSession(pool, token, now): Promise<number | null>` (writes `last_seen_at` at most once an hour), `deleteStaleGuests(pool, now): Promise<number>`
  - In `api.ts`: `interface Player { nickname: string; position: Position; look: Look }`, `interface Me { player: Player | null; account: "none" | "guest" | "permanent" }`
  - `GET /api/me` → `Me`; `POST /api/player` (creates account, session and player) → 201 `Player`; `PATCH /api/player` `{ look?, position? }` → `Player`
  - Errors: 409 `nickname_taken`, 400 `nickname_length | nickname_characters | nickname_refused`, 409 `player_exists`, 401 `no_session`, 429 `too_many_requests`

- [ ] **Step 1:** Write the failing tests.

```ts
// nickname.test.ts
test.each([["ab", "length"], ["a".repeat(21), "length"], ["a<b>c", "characters"], ["  Zoé  ", { nickname: "Zoé", key: "zoe" }]]);
test("case, accents and separators give the same key");        // "Jean-Mi", "jean mi", "JEANMI"
test("refused words are found in both languages, accents and digits included, but not inside innocent words");

// player.db.test.ts
test("a visitor without a cookie has no account, and none is created"); // GET /api/me writes nothing
test("creating a player sets an HttpOnly, SameSite=Lax cookie and /api/me then returns the player");
test("the database holds no usable token");                    // stored value differs from the cookie
test("two simultaneous creations with the same nickname: one 201, one 409 nickname_taken, one account left");
test("a second creation in the same session is a 409 player_exists");
test("look and position can change, the nickname cannot");
test("a write coming from another site is refused");           // Sec-Fetch-Site: cross-site or a foreign Origin -> 403
test("the 31st creation within an hour from one address is a 429");

// sessions.db.test.ts
test("a session ends 90 days after the last visit");
test("a guest is deleted after 30 days without a visit, with the player, and the nickname is free again");
```

- [ ] **Step 2:** Run `TEST_DATABASE_URL=… npm run test:all`. Expected: FAIL.
- [ ] **Step 3:** Implement. Unique violations on `nickname_key` become `nickname_taken`. `main.ts` runs `deleteStaleGuests` at startup and every hour.
- [ ] **Step 4:** Run `npm run typecheck && TEST_DATABASE_URL=… npm run test:all`. Expected: PASS.
- [ ] **Step 5:** Commit, push, mark the PR ready when CI is green.

### Task 3: Creating and changing the player

Branch `feat/player-creation`, PR title `feat(web): create and restyle the player`.

**Files:**
- Create: `web/src/session/{api.ts,usePlayer.tsx}`, `web/src/views/{Create,Appearance}.tsx`, `web/src/character/Editor.tsx`
- Modify: `web/src/App.tsx`, `web/src/views/Home.tsx`, `web/src/i18n/{en,fr}.ts`, `web/src/styles.css`
- Test: `web/test/Create.test.tsx`, `web/test/Appearance.test.tsx`, `web/e2e/create.spec.ts` (API answers given by `page.route`)

**Interfaces:**
- Consumes: Task 1 and the routes of Task 2
- Produces: `usePlayer(): { me: Me | "loading" | "unreachable"; create(...); update(...); refresh() }`, `Editor({ look, onChange })`, `class ApiError { code: string }`

Screens: a visitor lands on the creation screen, with a random player already drawn: big character on top, previous and next arrows per feature, "Surprise me", position with one funny line each, nickname, one button. Home shows the character on the pitch, nickname, position and a link to change the look.

- [ ] **Step 1:** Write the failing tests: arrows wrap around and redraw; "Surprise me" keeps the nickname; each server error shows its own translated sentence next to the nickname; a double tap sends one request; an unreachable server keeps everything typed and offers to retry; a guest who returns lands on Home; a browser test creates a player at 320 px with the keyboard only, without horizontal scrolling.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test && npm run typecheck && E2E_BROWSERS=chromium npm run e2e -- --trace off`. Expected: PASS.
- [ ] **Step 5:** Play it once for real against PostgreSQL, take phone screenshots for Antoine, commit, push, mark the PR ready when CI is green.

### Task 4: Permanent accounts on the server

Branch `feat/permanent-accounts`, PR title `feat(server): add permanent accounts`.

**Files:**
- Create: `server/src/db/migrations/003_sign_up.sql`, `server/src/accounts/{password,tokens}.ts`, `server/src/mail/{mailer,messages}.ts`, `server/src/routes/account.ts`
- Modify: `server/src/{app,config,main}.ts`, `compose.yaml`, `.env.example`, `docs/hosting.md`
- Test: `server/test/password.test.ts`, `server/test/mail.test.ts`, `server/test/account.db.test.ts`

**Interfaces:**
- Consumes: Task 2's sessions and accounts
- Produces:
  - `accounts` gains `email` (unique, lower case, null for guests) and `password_hash`; table `tokens (token_hash, account_id, kind 'confirm' | 'reset', email, password_hash, expires_at)`
  - `interface Mailer { send(mail: { to: string; subject: string; text: string }): Promise<void> }` in `Deps`; `fakeMailer()` for tests
  - `Config` gains `mail: { host, port, user, password, from } | null`, read from `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` and `MAIL_FROM`; some without the others are a `ConfigError`
  - `POST /api/account/sign-up { email, password }` → 202; `POST /api/account/confirm { token }` → 204; `POST /api/account/login { email, password }` → 204 or 401 `wrong_credentials`; `POST /api/account/logout` → 204; `POST /api/account/forgot { email }` → 202; `POST /api/account/reset { token, password }` → 204; `DELETE /api/account { password? }` → 204
  - A used, unknown or expired token: 410 `link_expired`

Links are `<BASE_URL>/confirm#token=…` and `/reset#token=…`: the part after `#` never reaches a server log, and only the button on the page uses the token. Confirmation lasts 24 hours, reset 1 hour, each works once.

- [ ] **Step 1:** Write the failing tests.

```ts
test("a password is hashed with its parameters and a fresh salt, and verified");
test("sign-up keeps the account a guest until confirmation, then permanent with the same player");
test("signing up with a known address gives the same 202, and its owner gets a mail saying the account exists");
test("two guests ask for the same address: the first confirmation wins, the second link answers 410");
test("a token works once, and not after its time");
test("login: unknown address and wrong password give the same answer, and both compute a hash");
test("10 failures in 15 minutes block this visitor for this address, known or not, and nobody else");
test("at most 3 mails an hour to one address");
test("a reset ends every other session");
test("deletion needs the password for a permanent account, removes every row and frees the nickname");
test("without SMTP settings, sign-up is a 503 mail_unavailable and the rest works");
test("neither address, password nor token appears in the log, even when the mail server fails");
test("each mail exists in English and French");
```

- [ ] **Step 2:** Run `TEST_DATABASE_URL=… npm run test:all`. Expected: FAIL.
- [ ] **Step 3:** Implement. The mail is sent after the transaction; a failure is logged by name only and the answer stays 202.
- [ ] **Step 4:** Run `npm run typecheck && TEST_DATABASE_URL=… npm run test:all`. Expected: PASS.
- [ ] **Step 5:** Commit, push, mark the PR ready when CI is green.

### Task 5: Account screens

Branch `feat/account-screens`, PR title `feat(web): add the account screens`.

**Files:**
- Create: `web/src/views/{SignUp,Login,Forgot,Reset,Confirm,Settings}.tsx`
- Modify: `web/src/App.tsx`, `web/src/views/{Home,Create}.tsx`, `web/src/i18n/{en,fr}.ts`, `web/src/styles.css`, `CLAUDE.md`
- Test: `web/test/account.test.tsx`, `web/e2e/account.spec.ts`

**Interfaces:**
- Consumes: Task 4's routes, `usePlayer`, `ApiError`

Home invites guests to sign up, once per visit and without blocking the game. Settings hold the language, the account state, logout and deletion. The language chosen on the site is the one of the mails.

- [ ] **Step 1:** Write the failing tests: fields have labels and the right `autocomplete`; the sign-up answer never says whether the address is known; login on a device where a guest plays asks for confirmation first and names the player left behind; logout as a guest warns that the player is lost; `Confirm` sends nothing before the button is pressed; `link_expired` shows a translated explanation and a way to get a new link; deletion asks for a second confirmation; no horizontal scrolling at 320 px on any screen.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test && npm run typecheck && E2E_BROWSERS=chromium npm run e2e -- --trace off`. Expected: PASS.
- [ ] **Step 5:** Play the whole path for real (guest, sign-up, confirmation, logout, login, reset, deletion) against PostgreSQL with a local test mailbox. Commit, push, mark the PR ready when CI is green.
