# Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An empty but tested Stadium Legends: a server with a database, a bilingual site served by it, browser tests, a Docker setup and automatic releases.

**Architecture:** npm monorepo with `server/` (HTTP API, database, serves the built site) and `web/` (single-page site). The server applies numbered SQL migrations at startup. Game rules come later, in `server/src/game/`, without database or network access.

**Tech Stack:** Node 26, TypeScript, Fastify 5, PostgreSQL 18 (`pg`, plain SQL), React 19, Vite 8, Vitest 5, Playwright, Docker Compose, Caddy, release-please.

**Spec:** `docs/superpowers/specs/2027-01-01-stadium-legends-design.md`, build order step 1. Steps 2 to 8 each get their own plan.

**Reference:** `AtiCommunity/application_steampromotracker` (same organization, AGPL-3.0). Where a task says "as in the reference", copy the named file's structure, translate comments to English and drop everything about Steam.

## Global Constraints

- Code, comments, branches, commits, PRs and docs in English. Player-facing text in English and French.
- One `type/description` branch and one draft PR per task, Conventional Commits. Mark the PR ready when CI is green. Never merge without Antoine's explicit agreement.
- CI only runs on PRs into `main`. Open each PR against `main`, after the previous one is merged; until then, keep the next branch local.
- `engines.node` is `>=26`. PostgreSQL 18 in Compose and CI.
- Root scripts read by the shared CI: `typecheck`, `test`, `test:all` (uses `TEST_DATABASE_URL`), `build`, `e2e`. Add each one in the task that makes it meaningful.
- License field `AGPL-3.0-only`, first version `0.1.0`, packages `@stadium/server` and `@stadium/web`.
- No secret in any file. Browser tests run with `--trace off`.
- Phones first: no horizontal scrolling from 320 px wide.

## Review Focus

1. The database is down or slow at request time: `/api/health` answers 503, and the process stays alive (Task 1).
2. Two servers start at once on an empty database: each migration runs once (Task 1).
3. An unknown `/api/...` address: JSON 404, never the site's HTML page (Task 3).
4. Browser language that is neither English nor French, or blocked local storage: the site shows in English and does not crash (Task 2).
5. An unknown page address typed by hand: a translated "not found" page with a way home (Task 2).

## Files

| File | Responsibility |
|---|---|
| `package.json`, `package-lock.json`, `.gitignore`, `.mega-linter.yml` | Workspaces, root scripts, lint settings |
| `server/src/config.ts` | Reads and checks environment variables |
| `server/src/db/pool.ts`, `migrate.ts`, `migrations/001_init.sql` | Connections, transactions, migrations |
| `server/src/app.ts`, `main.ts` | HTTP application, startup and shutdown |
| `server/src/api.ts` | Types shared with the site, no import |
| `server/src/content-policy.ts` | Content Security Policy, no import |
| `web/src/i18n/en.ts`, `fr.ts`, `index.ts`, `useLocale.tsx` | Texts, translation, current language |
| `web/src/App.tsx`, `views/Home.tsx`, `views/NotFound.tsx` | Site shell |
| `web/e2e/` | Browser tests |
| `Dockerfile`, `compose.yaml`, `deploy/Caddyfile`, `.env.example` | Hosting |
| `.github/workflows/release.yml`, `release-please-config.json`, `.release-please-manifest.json` | Releases |
| `CLAUDE.md`, `docs/hosting.md` | How to work here, how to host |

---

### Task 1: Server with database and health check

Branch `feat/server-foundation`, PR title `feat(server): add the server foundation`.

**Files:**
- Create: `package.json`, `package-lock.json`, `.gitignore`, `.mega-linter.yml`, `server/package.json`, `server/tsconfig.json`, `server/src/{config,app,main,api}.ts`, `server/src/db/{pool,migrate}.ts`, `server/src/db/migrations/001_init.sql`
- Test: `server/test/config.test.ts`, `server/test/app.test.ts`, `server/test/migrate.db.test.ts`, `server/test/helpers/db.ts`

**Interfaces:**
- Produces:
  - `loadConfig(env: NodeJS.ProcessEnv): Config`, `interface Config { databaseUrl: string; baseUrl: string; port: number }`, `class ConfigError extends Error`
  - `createPool(url: string, schema?: string): pg.Pool`, `transaction<T>(pool: pg.Pool, work: (client: pg.PoolClient) => Promise<T>): Promise<T>`
  - `migrate(pool: pg.Pool): Promise<void>`
  - `buildApp(deps: Deps): Promise<FastifyInstance>`, `interface Deps { config: Config; pool: pg.Pool; now(): Date; webRoot?: string; logStream?: { write(line: string): void } }`
  - `interface Health { status: "ok" | "unavailable"; version: string }` in `api.ts`
  - `withSchema(work: (pool: pg.Pool) => Promise<void>): Promise<void>` in `helpers/db.ts`: runs on a fresh schema and drops it afterwards

- [ ] **Step 1:** Create the workspace files. Root scripts: `test`, `typecheck` (all workspaces), `test:all` (`npm run test:all -w @stadium/server`). TypeScript options and `.mega-linter.yml` as in the reference. Install the same dependency versions as the reference for what this task uses (`fastify`, `pg`, `typescript`, `vitest`, types).
- [ ] **Step 2:** Write the failing tests.

```ts
// config.test.ts
test("port defaults to 3000", () => expect(loadConfig({ DATABASE_URL: "postgres://x/y", BASE_URL: "https://game.example" }).port).toBe(3000));
test.each(["DATABASE_URL", "BASE_URL"])("%s is required and named in the error", (name) => {
  const env = { DATABASE_URL: "postgres://x/y", BASE_URL: "https://game.example", [name]: "" };
  expect(() => loadConfig(env)).toThrow(ConfigError);
  expect(() => loadConfig(env)).toThrow(name);
});
test("a wrong port is refused", () => expect(() => loadConfig({ DATABASE_URL: "postgres://x/y", BASE_URL: "https://game.example", PORT: "abc" })).toThrow("PORT"));

// app.test.ts (pool replaced by { query } stubs)
test("health is 200 when the database answers");            // body { status: "ok", version: <server/package.json version> }
test("health is 503 when the database fails");              // body.status "unavailable", and no error detail in the body
test("health is 503 after 2 seconds of silence");           // query never resolves, fake timers
test("an unknown /api address is a JSON 404");              // body { error: "not_found" }
test("the log never contains a query string");              // GET /api/health?token=secret, log without "secret"

// migrate.db.test.ts
test("applies every file once, in order");                  // schema_migrations = sorted file names, second call changes nothing
test("two simultaneous starts apply each file once");       // Promise.all([migrate(a), migrate(b)]) resolves
test("an unknown applied migration is refused");            // insert "999_future.sql" -> rejects with ConfigError
```

- [ ] **Step 3:** Run `npm test` and `TEST_DATABASE_URL=… npm run test:all`. Expected: FAIL, modules not found.
- [ ] **Step 4:** Implement the files. `001_init.sql` creates `settings (key text PRIMARY KEY, value text NOT NULL)`. `migrate` takes an advisory lock inside one transaction. `main.ts` loads the config, migrates, listens on `0.0.0.0`, and on `SIGTERM` closes the server then the pool; a `ConfigError` prints its message only and exits with code 1.
- [ ] **Step 5:** Run `npm run typecheck && TEST_DATABASE_URL=… npm run test:all`. Expected: PASS.
- [ ] **Step 6:** Commit `feat(server): add the server foundation`, push, open the draft PR.

### Task 2: Bilingual site shell

Branch `feat/web-shell`, PR title `feat(web): add the bilingual site shell`.

**Files:**
- Create: `web/package.json`, `web/tsconfig.json`, `web/vite.config.ts`, `web/index.html`, `web/src/main.tsx`, `web/src/App.tsx`, `web/src/views/{Home,NotFound}.tsx`, `web/src/i18n/{en,fr,index}.ts`, `web/src/i18n/useLocale.tsx`, `web/src/styles.css`
- Modify: `package.json` (workspace `web`, script `build`, `test:all` also runs the web tests)
- Test: `web/test/i18n.test.ts`, `web/test/App.test.tsx`, `web/test/setup.ts`

**Interfaces:**
- Produces:
  - `type Locale = "en" | "fr"` in `server/src/api.ts`, reused by the site
  - `en: Record<string, string>` declared `as const`, `type MessageKey = keyof typeof en`, `fr: Record<MessageKey, string>`, so that a missing French text fails `typecheck`
  - `translate(locale: Locale, key: MessageKey, params?: Record<string, string | number>): string`, with `{name}` placeholders
  - `pickLocale(saved: string | null, browser: readonly string[]): Locale`
  - `useLocale(): { locale: Locale; setLocale(l: Locale): void; t(key: MessageKey, params?: Record<string, string | number>): string }`, choice kept under the local storage key `stadium:locale`

- [ ] **Step 1:** Write the failing tests.

```ts
// i18n.test.ts
test.each([
  [null, ["fr-CA", "en"], "fr"], [null, ["de", "fr"], "fr"], [null, ["de"], "en"], [null, [], "en"],
  ["fr", ["en"], "fr"], ["klingon", ["fr"], "fr"],
])("pickLocale(%s, %s) is %s", (saved, browser, expected) => expect(pickLocale(saved, browser)).toBe(expected));
test("both languages have the same keys and placeholders");  // compare sorted keys and the {…} sets of each key
test("no text is empty");

// App.test.tsx
test("switching to French translates the page and sets html lang to fr");
test("the choice survives a reload");                         // unmount, render again
test("works when local storage throws");                      // getItem and setItem throw: English page, switch still works
test("an unknown address shows the not-found page with a link home");
```

- [ ] **Step 2:** Run `npm test -w @stadium/web`. Expected: FAIL.
- [ ] **Step 3:** Implement. The home page shows the game's name, the line "Your career starts on the bench." / "Ta carrière commence sur le banc." and the language switch. Not-found page: "This page was sent off." / "Cette page a pris un carton rouge." No router library: `App` reads `location.pathname`. Plain CSS, no inline style, `assetsInlineLimit: 0`.
- [ ] **Step 4:** Run `npm run typecheck && npm test && npm run build`. Expected: PASS, and `web/dist/index.html` exists.
- [ ] **Step 5:** Commit `feat(web): add the bilingual site shell`, push, open the draft PR.

### Task 3: The server serves the site, browser tests

Branch `feat/serve-site`, PR title `feat(server): serve the site`.

**Files:**
- Create: `server/src/content-policy.ts`, `web/playwright.config.ts`, `web/e2e/serve.ts`, `web/e2e/shell.spec.ts`
- Modify: `server/src/app.ts`, `package.json` (script `e2e`: `npm run e2e -w @stadium/web --`)
- Test: `server/test/site.test.ts`

**Interfaces:**
- Consumes: `buildApp`, `Deps.webRoot` (Task 1); the built site (Task 2)
- Produces: `CONTENT_POLICY: string`; `web/e2e/serve.ts` starts `buildApp` on port 4173 with a stub pool, for every later browser test

- [ ] **Step 1:** Write the failing tests.

```ts
// site.test.ts (webRoot = temporary folder with index.html and assets/app-123.js)
test("GET / returns the page with the security headers");     // content-security-policy === CONTENT_POLICY, x-content-type-options "nosniff", referrer-policy "no-referrer"
test("a page address returns index.html with status 200");    // GET /club, accept: text/html
test("index.html is not cached, hashed assets are");          // "no-cache"; "public, max-age=31536000, immutable"
test("an unknown /api address stays a JSON 404");             // even with accept: text/html
test("a missing asset is a 404, not the page");               // GET /assets/nope.js

// shell.spec.ts
test("no horizontal scrolling at 320, 390, 768 and 1280 px"); // scrollWidth <= clientWidth in both languages
test("switching language works and no console error appears"); // also proves that the content policy blocks nothing
```

- [ ] **Step 2:** Run both. Expected: FAIL.
- [ ] **Step 3:** Implement with `@fastify/static`. `CONTENT_POLICY` is `default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`. Playwright config as in the reference, `E2E_BROWSERS` and `E2E_CHROMIUM_PATH` included.
- [ ] **Step 4:** Run `npm run test:all` and `E2E_BROWSERS=chromium npm run e2e -- --trace off`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(server): serve the site`, push, open the draft PR.

### Task 4: Docker setup and hosting guide

Branch `feat/docker`, PR title `feat(deploy): add the Docker setup`.

**Files:**
- Create: `Dockerfile` (targets `web-build`, `server`), `.dockerignore`, `compose.yaml` (`db`, `server`, `caddy`), `deploy/Caddyfile`, `.env.example`, `docs/hosting.md`
- Test: `server/test/deploy.test.ts`

**Interfaces:**
- Consumes: the variables of `loadConfig` (Task 1)
- Produces: variables `SITE_ADDRESS`, `BASE_URL`, `POSTGRES_PASSWORD`; Compose project name `stadium-legends`

- [ ] **Step 1:** Write the failing tests: every variable used in `compose.yaml` is in `.env.example`; `.env.example` holds no value for `POSTGRES_PASSWORD`; only `caddy` publishes ports; `.env` is ignored by both Git and Docker.
- [ ] **Step 2:** Run `npx vitest run test/deploy.test.ts` in `server/`. Expected: FAIL.
- [ ] **Step 3:** Write the files as in the reference: unprivileged user, `cap_drop: [ALL]`, `no-new-privileges`, health check on the database, bounded logs. `docs/hosting.md` covers requirements, first start, update, backup and restore.
- [ ] **Step 4:** Run the test (PASS), then `docker compose config -q` with a filled temporary `.env`. Build and start it if Docker works in the environment, and check that `/api/health` answers 200; otherwise say in the PR that the image was not run.
- [ ] **Step 5:** Commit `feat(deploy): add the Docker setup`, push, open the draft PR.

### Task 5: Automatic releases

Branch `ci/release-please`, PR title `ci: add automatic releases`.

**Files:**
- Create: `.github/workflows/release.yml`, `release-please-config.json`, `.release-please-manifest.json`

- [ ] **Step 1:** Copy the three files from the reference. Package name `stadium-legends`, manifest `{".":"0.0.0"}`, `"initial-version": "0.1.0"`, `"bump-minor-pre-major": true`, English changelog sections (Features, Fixes, Performance, Refactoring, Documentation). Keep the versions of `server`, `web` and the lock file in sync. Pin the shared workflow to the current commit of `shared-workflows`' `main`.
- [ ] **Step 2:** Check: both JSON files parse, `actionlint` and `zizmor --offline` report nothing if they can be installed; otherwise the CI runs them.
- [ ] **Step 3:** Commit `ci: add automatic releases`, push, open the draft PR. Say in it that Antoine must allow "GitHub Actions to create and approve pull requests" in the repository settings.

### Task 6: Working guide

Branch `docs/working-guide`, PR title `docs: add the working guide`.

**Files:**
- Create: `CLAUDE.md`
- Modify: `README.md`

- [ ] **Step 1:** `CLAUDE.md`, under 80 lines: what the game is, architecture, commands, conventions (the Global Constraints above), known traps (migration numbers also taken by open PRs, never edit a merged migration), where the docs are. Every command in it must have been run.
- [ ] **Step 2:** `README.md`: what the game is, how to run it locally, links to the hosting guide, the design and the license. State that the game is independent and uses no real player, club or brand.
- [ ] **Step 3:** Commit `docs: add the working guide`, push, open the draft PR.
