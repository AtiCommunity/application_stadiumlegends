# Match Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** As soon as they are created, a player is hired by a ridiculous club and watches it play, moment by moment, in a funny report that ends with their grade, their coins and their first popularity points.

**Architecture:** `playMatch` is a pure function: two line-ups and a seed in, the whole match out. The server plays a match once, when it is created, and stores the result: a later change of the rules never rewrites an old match. Moments hold template references, not text, so each reader gets their own language. The server only sends the moments whose time has come.

**Tech Stack:** the one of the previous steps, nothing new.

**Spec:** `docs/superpowers/specs/2027-01-01-stadium-legends-design.md`, section "The match" and build order step 4.

## Global Constraints

- Those of `2027-01-01-progress.md`, unchanged: English everywhere except the texts of the game, one draft PR per task, no merge without Antoine's agreement, no `style` attribute or `data:`, 320 px, "now" from `deps.now()`, ledger for every coin.
- At least 12 lines per type of action and per language, never the same one twice in a match.
- The server never sends, in any answer, a moment, a score, a grade or a reward that has not happened yet.
- No real player, club or brand, in names, crests and shirts either.
- Migration: `006_matches.sql` (Task 3). Check open PRs for the next free number first.

## Decisions made here (Claude's calls)

- **The welcome match lasts 60 seconds**, not five minutes like the others: the design wants a first match watched less than three minutes after arriving.
- **No club table yet.** Sixteen game-run clubs exist as content (identifier, crest, colours), with a name in each language. The player's first club is drawn among them and stored on the player as an identifier. Step 5 turns them into real clubs and adds the other 32.
- **Line-ups are snapshots**: names, positions and strengths are copied into the match. Renaming or deleting a player later breaks no report; a deleted account leaves an anonymous name.
- **Fictional players** have a name made from two lists (a first name, a football word) that work in both languages. In the welcome match their strength lies between 80% and 120% of a beginner's.
- **Strength** is the talent in the position played, plus the bonus of the food still active at kick-off.
- **Five types of action**: goal, save, miss, block, woodwork. Plus opening, half-time and final lines, 6 of each.
- **Rewards** for the selected player, credited at their first visit after the final whistle:

| Setting | Starting value |
|---|---|
| Key moments | 10 to 14 |
| Coins per match | 20, +10 for a win, +5 for a draw |
| Popularity per match | the grade, rounded, +3 for a win |
| Grade | 1 to 10 by halves, around 6 for an ordinary match |

- **The 28-day simulation** replaces its guess about popularity by four real matches a day, and may change these values and the popularity levels.
- **Kick-offs four times a day** need clubs and leagues: they come with steps 5 and 6. Until then the only match is the welcome one.

## Review Focus

1. Reading the network traffic during a match must not reveal the end, the total number of moments included (Task 3).
2. Two tabs opened at the final whistle credit the reward once (Task 3).
3. A phone whose clock is wrong, or that slept during the match, shows the right moment on return (Task 4).
4. A match between very unequal sides, or with equal strengths of zero, still ends with a plausible score (Task 1).
5. A screen reader hears each new moment once, and motion stays still for people who ask for less of it (Task 4).

## Files

| File | Responsibility |
|---|---|
| `server/src/game/match.ts` | Plays a match |
| `server/src/game/grades.ts` | Grades and rewards |
| `server/src/game/strength.ts` | Strength of a player in a position, food included |
| `server/src/content/{clubs,names}.ts` | Game-run clubs, names of fictional players |
| `server/src/matches/` | Creating, reading and settling matches in the database |
| `server/src/routes/matches.ts` | HTTP routes |
| `web/src/matches/Crest.tsx` | Crest made of a shape, two colours and a symbol |
| `web/src/views/Match.tsx` | The match, live then finished |

---

### Task 1: The engine

Branch `feat/match-engine`, PR title `feat(game): play matches`.

**Files:**
- Create: `server/src/game/{match,grades,strength}.ts`
- Modify: `server/src/game/settings.ts`, `server/test/game/balance.test.ts`
- Test: `server/test/game/{match,grades,strength}.test.ts`

**Interfaces:**
- Consumes: `createRandom`, `talentPoints`, `totalSkills`, `foodEffect`
- Produces:
  - `strength(skills: Skills, position: Position, food: Food | null): number`
  - `interface Lineup { players: { name: string; position: Position; strength: number }[] }`, always 1 goalkeeper, 4 defenders, 3 midfielders, 3 forwards
  - `type Action = "goal" | "save" | "miss" | "block" | "woodwork"`
  - `interface Moment { minute: number; side: "home" | "away"; action: Action; line: number; actor: number; rival: number }`, where `actor` attacks and `rival` defends, as indexes in the line-ups
  - `playMatch(home: Lineup, away: Lineup, seed: string): { moments: Moment[]; score: [number, number]; grades: [number[], number[]]; opening: number; halfTime: number; final: number }`
  - `matchReward(grade: number, result: "win" | "draw" | "loss"): { coins: number; popularity: number }`

- [ ] **Step 1:** Write the failing tests.

```ts
test("the same line-ups and seed always give the same match");
test("10 to 14 moments, in order, from minute 1 to 90");
test("the score is the number of goals of each side");
test("no line is used twice for the same action in a match");
test("equal sides win equally often, and some matches are draws");            // 4000 matches: 50% +/- 3 of the decided ones, draws 15% to 35%
test("a side 20% stronger wins 60% to 70% of the matches");                    // 4000 matches
test("better midfielders attack more often");
test("a better goalkeeper concedes fewer goals");
test("very unequal sides, or sides without any strength, still give fewer than 10 goals");
test("grades go from 1 to 10 by halves, and average 5.5 to 6.5");
test("scorers and goalkeepers who save are graded above their team's average");
test("a win never pays less than a draw, nor a draw less than a loss; a loss still pays");
test("food raises the strength by its bonus on one skill only");
```

- [ ] **Step 2:** Run `npm test`. Expected: FAIL, modules not found.
- [ ] **Step 3:** Implement. The side that attacks is drawn from the midfielders' strengths, the action from the forward against a defender, then the goalkeeper. One exponent in `settings.ts` decides how much a difference weighs: adjust it until the 65% test passes.
- [ ] **Step 4:** Feed four matches a day into the 28-day simulation in place of its guess, with absent days included: an absent player is still selected. Adjust rewards and popularity levels so that its existing tests pass and the committed player reaches level 10 no earlier than day 25. Write the result in the PR.
- [ ] **Step 5:** Run `npm test && npm run typecheck`. Expected: PASS. Commit, push, mark the PR ready when CI is green.

### Task 2: The clubs and the commentary

Branch `feat/match-content`, PR title `feat(web): write the commentary and draw the crests`.

**Files:**
- Create: `server/src/content/{clubs,names}.ts`, `web/src/matches/Crest.tsx`, `web/src/matches/commentary.ts`
- Modify: `web/src/i18n/{en,fr}.ts`, `Dockerfile`
- Test: `web/test/commentary.test.tsx`, `server/test/content.test.ts`

**Interfaces:**
- Consumes: `Action`, `Moment`, `Lineup`
- Produces:
  - `CLUBS: Record<string, { shape: 0 | 1 | 2 | 3; symbol: string; colours: [string, string] }>` (16), `FIRST_NAMES`, `LAST_NAMES` (40 each)
  - `fictionalName(random): string`
  - Texts `club.<id>`, `club.<id>.line`, `match.<action>.<0-11>` with `{actor}`, `{rival}`, `{club}`, `match.opening.<0-5>`, `match.halfTime.<0-5>`, `match.final.<win|draw|loss>.<0-5>`
  - `<Crest club />`, `momentText(t, moment, line-ups): string`

- [ ] **Step 1:** Write the failing tests: 12 lines per action and 6 per other kind in both languages; every line names at least the `{actor}` or the `{rival}`, and no unknown placeholder remains; no two lines are identical in a language; 1600 possible names without duplicates; each crest differs, without `style`, `data:` or shared id.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement. Jokes are written in each language, not translated. They never assume the gender of `{actor}` or `{rival}`.
- [ ] **Step 4:** Print five whole matches in each language and read them aloud: fix what repeats or does not read well after another line. Share one match in French and the sheet of crests on the project thread.
- [ ] **Step 5:** Run `npm test && npm run typecheck`. Expected: PASS. Commit, push, mark the PR ready when CI is green.

### Task 3: Matches on the server

Branch `feat/match-api`, PR title `feat(server): hire players and play their welcome match`.

**Files:**
- Create: `server/src/db/migrations/006_matches.sql`, `server/src/matches/{create,read,settle}.ts`, `server/src/routes/matches.ts`
- Modify: `server/src/{api,app,main}.ts`, `server/src/accounts/accounts.ts`, `server/src/progress/actions.ts`
- Test: `server/test/matches.db.test.ts`

**Interfaces:**
- Consumes: Tasks 1 and 2, `changeState`, `move`
- Produces:
  - Table `matches (id, kind, kick_off, seconds, home_club, away_club, home jsonb, away jsonb, result jsonb)`, table `match_players (match_id, account_id, side, place, settled_at, primary key (match_id, account_id))`, `players.club text`
  - In `api.ts`: `Player` gains `club: string`; `interface Match { id: number; now: string; kickOff: string; home: Side; away: Side; you: { side: "home" | "away"; place: number } | null; score: [number, number]; moments: Moment[]; nextAt: string | null; end: MatchEnd | null }`, where `MatchEnd` holds the final line, the grades and the player's reward
  - `GET /api/matches/latest` → `Match | null`, `GET /api/matches/:id` → `Match`, 404 when it does not exist or is older than 14 days
  - `Progress` gains `match: { id: number; over: boolean } | null`

- [ ] **Step 1:** Write the failing tests.

```ts
test("creating a player hires them and starts their welcome match, or does nothing at all");
test("the player is in the line-up, in their position, under their nickname");
test("before its time, no answer contains a moment, the final score, a grade, a reward or how many moments remain");
test("moments appear one after the other, and nextAt says when to ask again");
test("coins and popularity are credited once, after the final whistle, whatever the number of tabs");
test("a player who leaves before the end is paid on their next visit");
test("the ledger still adds up");
test("a match keeps its result when the player is restyled, moves or is deleted");
test("matches older than 14 days are removed, settled ones only");
test("someone else's match can be read, without their reward");
```

- [ ] **Step 2:** Run `npm run test:all`. Expected: FAIL.
- [ ] **Step 3:** Implement. Settling runs in `changeState`, like collecting an activity.
- [ ] **Step 4:** Run `npm run test:all && npm run typecheck`. Expected: PASS.
- [ ] **Step 5:** Commit, push, mark the PR ready when CI is green.

### Task 4: Watching the match

Branch `feat/match-screen`, PR title `feat(web): watch matches`.

**Files:**
- Create: `web/src/views/{Hired,Match}.tsx`, `web/src/matches/{useMatch,Scoreboard}.tsx`
- Modify: `web/src/App.tsx`, `web/src/views/{Create,Home}.tsx`, `web/src/i18n/{en,fr}.ts`, `web/src/styles.css`
- Test: `web/test/Match.test.tsx`, `web/e2e/match.spec.ts`

**Interfaces:**
- Consumes: Task 3's routes, `<Crest />`, `momentText`, `<Character />`
- Produces: `/hired` (the club's crest, its line, the shirt handed over, a button to the pitch), `/match/:id`, and the last match on the home screen

- [ ] **Step 1:** Write the failing tests: creation leads to the contract, then to the match; a new moment appears without a reload and is announced once; the score changes with the goal, never before; returning to the tab catches up; the end shows grades, coins and popularity; the player's own line stands out; the home screen leads back to the report; an unknown match says so; no horizontal scrolling at 320 px with the longest names.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test && npm run typecheck && E2E_BROWSERS=chromium npm run e2e -- --trace off`. Expected: PASS.
- [ ] **Step 5:** Play from creation to the final whistle for real, and time it: under three minutes. Share screenshots on the project thread. Commit, push, mark the PR ready when CI is green.
