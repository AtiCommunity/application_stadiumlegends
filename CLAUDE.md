# CLAUDE.md: Stadium Legends

A humorous football career game for the browser: train a player, buy absurd gear, join a club, climb the player and club rankings. Wide audience, phones first. The design in `docs/superpowers/specs/` is the reference for every rule of the game.

## Architecture

npm monorepo, Node 26, TypeScript without a build step on the server.

- `server/`: Fastify API, PostgreSQL through `pg` and plain SQL, serves the built site. Migrations in `server/src/db/migrations/` run at startup.
- `server/src/game/`: the rules of the game, as functions without database, network or clock. `settings.ts` holds every balance number, `server/src/content/` what exists in the game.
- `web/`: React site built by Vite. It shares `server/src/api.ts` and `look.ts` with the server; they import nothing else.
- `compose.yaml`: PostgreSQL, the server and Caddy. `compose.test.yaml` turns it into a private test instance, behind Tailscale, with the shortcuts of `server/src/test-mode.ts` (`TEST_MODE=1`, never in `compose.yaml`).

## Commands

- `npm ci`, then `npm run typecheck`.
- `npm test`: every test that needs no database.
- `TEST_DATABASE_URL=postgres://… npm run test:all`: every test. Each database test uses its own schema and drops it.
- One file: `npx vitest run test/app.test.ts` in `server/` or `web/`.
- `npm run build`: builds the site into `web/dist`.
- `E2E_BROWSERS=chromium npm run e2e -- --trace off`: browser tests against the built site. `E2E_CHROMIUM_PATH` points to an installed Chromium.

## Conventions

- Code, comments, commits, PRs and docs in English. Player-facing text in English **and** French, only in `web/src/i18n/en.ts` and `fr.ts`.
- Branches `type/short-description`, never work on `main`, never `claude/…`. Conventional Commits, one PR per change, squash merge with the PR title.
- Open the draft PR as soon as the branch exists: push the first commit and create the PR right away, into `main`. Mark it ready when CI is green. **Never** merge, tag or delete a branch without Antoine's explicit agreement; the release PR needs its own.
- Independent PRs: every branch starts from an up-to-date `main`, never from another branch. A change that needs an open PR waits for its merge.
- Tests first. Game rules are tested without a database.
- No key, password or credential in any file, test, log or message, not even a fake one shaped like a real one: the CI refuses it.
- No real player, club or brand name.

## Releases

`release.yml` runs release-please on each merge into `main`. It keeps a release PR up to date with the next version and `CHANGELOG.md`; merging that PR creates the tag and the GitHub release. Never change a version by hand. The CI of that PR only starts once Antoine clicks "Approve workflows to run" on it. release-please requires the repository setting "Allow GitHub Actions to create and approve pull requests".

## Known traps

- **CI** comes from `AtiCommunity/shared-workflows` and only runs on PRs into `main`. It reads the root scripts `typecheck`, `test:all`, `build` and `e2e`.
- **Migrations**: before adding one, look at the next number in open PRs too. Never edit a merged migration.
- **Content policy** (`server/src/content-policy.ts`): no inline script or style, no `data:` address, nothing from another site.
- **Shared files**: a server file imported by the site must also be copied in the `web-build` stage of the `Dockerfile`; `server/test/deploy.test.ts` checks it.
- **A new item** needs an entry in `server/src/content/items.ts`, a drawing in `web/src/character/gear/` and its two texts in each language; `web/test/Gear.test.tsx` checks all three. A new food works the same way: `foods.ts`, and its drawing in `web/src/character/Food.tsx`.
- **Sizes of screens**: in `web/src/styles.css`, use `@media (--wide)` and `(--narrow)`, never `768px`. A tablet upright is laid out as a phone, on its side as a computer, and everything grows with it: sizes in `rem`, not in pixels.
- **Phones held upright** (`--phone`, `usePhone()`) have their own interface, in `web/src/phone.css`: a screen opens on its scene, whole and uncovered, then scrolls; what does not belong to the first look has a folder. Computers never scroll the page. `web/e2e/pages.spec.ts` checks the first, `fit.spec.ts` the second.
- **Mail links** carry their token after `#` and do nothing until a button is pressed: servers never log it, and mail scanners cannot use it up.

## Documentation

- `docs/superpowers/specs/`: designs, and `docs/superpowers/plans/`: plans by build step.
- `docs/hosting.md`: installation, update, backup, restore, private test instance.
