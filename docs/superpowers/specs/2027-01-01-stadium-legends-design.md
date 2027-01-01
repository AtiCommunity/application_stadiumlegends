# Stadium Legends: first version design

Status: waiting for Antoine's approval. Points marked **(Claude's call)** were not decided by Antoine and can be changed.

## Intent

A humorous football game in the spirit of "Soccer Star, le jeu de foot délirant" (Playa Games), for a wide audience. You improve one player with absurd gear and training, and watch them climb the rankings.

What brought Antoine back to the original every day: "the urge to improve the character to climb the ranking". The first version has to get this right before anything else.

## Goals

- Create a player and play a first duel in under three minutes.
- Ten minutes a day are enough to progress, and every visit shows visible progress.
- Two rankings given equal prominence: best players and best clubs.
- Humour everywhere: items, odd jobs, match reports, even error messages.
- The game feels alive from day one, even with few sign-ups.
- Everything the player sees is available in English and in French.

## Non-goals for this version

Payments, app stores, chat between players, languages other than English and French, notifications, paid transfers between clubs, matches steered live by the player, going live (Antoine handles hosting).

## Anti-goals

- Staying online all day gives a decisive advantage.
- A newcomer has no chance of climbing.
- An upgrade shows neither on the character nor in the numbers.
- A name, drawing or text is taken from Soccer Star, or refers to a real player, club or brand.
- The humour hurts a group of people instead of mocking the football world.

## Approaches

1. **Custom website (chosen, see below).** A server computes everything, a site displays it, characters are layered drawings. Loads fast, hard to cheat, easy to add content. Animations stay simple.
2. **Game engine (Godot, Unity).** Better animations, but a heavy first load, costlier menus, and a server is still needed.
3. **Site on a managed backend (Supabase).** Quick start, but game rules and scheduled matches fit poorly, and the project depends on a vendor.

Claude recommended the first. Antoine did not pick it in so many words: he asked to follow the way Steam Promo Tracker works, which is built like this. Approving this document confirms the choice.

## The character

- Unique **nickname**, 3 to 20 characters.
- **Looks**: skin, head, eyes, nose, mouth, ears, hair, facial hair. Free to change at any time.
- **Position**: goalkeeper, defender, midfielder, forward. Can change at any time, except for a match that has already started.
- **Five skills**, all useful in every position, with different weights **(Claude's call)**:

| Position | Shooting | Passing | Tackling | Reflexes | Stamina |
|---|---|---|---|---|---|
| Goalkeeper | 5 | 10 | 15 | 50 | 20 |
| Defender | 5 | 15 | 45 | 15 | 20 |
| Midfielder | 15 | 40 | 15 | 5 | 25 |
| Forward | 50 | 15 | 5 | 10 | 20 |

The displayed **strength** is the weighted average of the skills (training + gear + food) for the position.

## A player's day

Game time is Paris time. The day changes at 04:00.

- **Energy**: 100 a day, reset to 100 at 04:00, no carry-over. The physio restores 25 for 1 star, at most twice a day.
- **Odd jobs**: three ridiculous offers of 2, 5 or 10 minutes, costing 5, 10 or 20 energy. They pay coins, more with popularity and the club's manager.
- **Training**: one skill, 5 minutes, 10 energy and a coin price that grows with the skill. It always succeeds and gives 1 point, plus the club coach's bonus.
- One activity at a time. It finishes even if the page is closed; the reward is credited on return.
- **Popularity**: earned in matches and duels, never lost. Its levels unlock better jobs and new items.
- **Catch-up**: training costs 30% less while the player is below the median strength of active players.

**Active** means: visited in the last 7 days. An inactive player is not selected by their club, earns nothing, cannot be challenged and is hidden from the rankings until they come back. A club with no active member does not play.

All balance numbers live in one settings file. A test simulates 28 days of a committed player, an occasional one (every other day) and a late starter. It checks that all three progress every week, and that the committed player never exceeds twice the occasional one's strength.

## Gear, shop and stars

- **Seven slots**, all visible on the character: head, shirt, shorts, socks, boots, gloves, accessory.
- Each item has a name, a funny line, a drawing, a required popularity level, a rarity (plain, dodgy, legendary) and a bonus to one or two skills. Example: "Flipper boots: +6 Stamina. Deadly in the rain, ridiculous the rest of the time."
- **Shop**: six items a day, specific to each player, paid in coins. Resale at 30% of the price.
- **Food**: a 24-hour bonus to one skill, one at a time.
- **Starting catalogue**: 56 items (per slot: 7 sold for coins and 1 legendary), 10 foods, 20 odd jobs.
- **Stars** are never sold. They pay for the physio and for the legendary item of the week (8 stars). The 7 legendary items rotate, one a week. They are mostly funny: their bonus never beats a dodgy item of the same level.

| Source of stars | Reward |
|---|---|
| 6th, then 7th day in a row | 1, then 2 |
| Season end in the top 10% of players | 3 |
| Top three players of the season | 10 (replaces the line above) |
| Members of the champion club | 5 |

**Daily login**: days 1 to 4 give coins, day 5 a food, days 6 and 7 stars, then back to day 1. A missed day goes back to day 1. The reward is given on the first visit of the day.

## Duels and the player ranking

- Five ranked duels a day, 10 energy each, against one of three opponents with a close rating. The same opponent only once a day.
- The opponent does not need to be online.
- **Elo-style rating**: starts at 1000, at most 24 points per duel. The challenged player gains or loses only half, and at most 24 points a day.
- A club match moves the rating by -3 to +3, depending on the player's match grade compared with the average grade. Being selected is therefore not enough to climb.
- **Rival**: the player just above, with the gap in points, and a challenge button when their rating allows it.
- The home screen shows the rank, its change since yesterday and the rival.

## Clubs

- Creating a club costs coins (about three days of play). A club has a unique name, a crest made from provided shapes, and at most 18 members.
- Open clubs are joined directly, closed clubs on request. One club per player, and a 24-hour wait after leaving before joining another.
- **Roles**: one president, captains, members. President and captains accept requests and set the line-up. Only the president appoints, excludes and spends the club's money. A president absent for 14 days is replaced by the longest-standing active captain, otherwise member.
- **Donations**: coins into the club's account, no refund. Members can see who gave.
- **Three upgrades**, levels 0 to 20, 2% bonus per level: stadium (coins earned in matches), coach (training points, fractions accumulate), manager (popularity and job pay).
- **Line-up**: 1 goalkeeper, 4 defenders, 3 midfielders, 3 forwards. Automatic (best strength in each position), and editable by president and captains. A player out of position plays with their strength for that position.
- **Empty places** are filled by substitutes with a beginner's strength. Recruiting anyone, even a beginner, never weakens a club.

## Club matches, seasons and the club ranking

- Four matches a day, at 10:00, 14:00, 18:00 and 22:00. Nobody needs to be online.
- The opponent is a club with close season points, different from the last four. At equal points, the closest strength. If the number of clubs is odd, a game-run club completes the round.
- 3 points for a win, 1 for a draw, 0 for a loss. Tie-break: goal difference, then goals scored.
- Every selected player earns coins and popularity, even after a defeat.
- **Season** of 28 days, starting on a Monday at 04:00. At the end: rewards, trophies kept on profiles, club points back to zero. Player ratings move three quarters of the way back to 1000, so veterans do not land on beginners. Skills, items, coins, stars and club upgrades are kept.
- A club created mid-season starts at zero and catches up at the next season.
- **Game-run clubs and players**: 30 clubs of 11 fictional players at launch, clearly marked. Their players can be challenged to duels. Their strengths are spread between 40% and 120% of the median of active players, and follow it every day. They appear in the rankings but receive nothing: rewards go to the best real players and clubs, and the 10% counts real players only. Game-run clubs retire one by one, with their players, at season end, once there are more than 30 active real clubs.

## The match

- A pure function computes the match from both sides and a seed: same input, same match.
- A club match has 10 to 14 key moments. Midfielders influence who attacks; forwards against defenders and goalkeeper decide the goal. The weaker side keeps a chance: a team 20% stronger wins about 65% of matches (checked by simulation).
- A duel has 5 key moments on the same engine. Both players use their strength for their own position, so no position has an advantage. The positions only change the jokes.
- Club matches can end in a draw. A drawn duel is settled by a penalty kick.
- **Report**: each key moment gives a funny line from templates, at least 12 per type of action and per language, never repeated within a match. The match stores template references, not text, so each reader gets their own language. Each player gets a grade out of 10.
- A club match unfolds over five minutes from kick-off; the server never sends what comes next in advance. Rankings update once it is over. Duels show at once. Reports are kept 14 days.

## Screens

Home (character, energy, activity, rival, next match), Progress (jobs, training, physio), Shop and wardrobe, Duels, Club, Rankings, Public profile, Settings. Designed for phones first (320 px), then widened up to desktop.

**Visual style: Antoine chooses.** An early PR shows three original drawing directions on the same character; the catalogue is only drawn after that choice. Drawings are layered SVG made for this game.

## Languages

- English and French from the first version, for the interface, items, jobs, reports, e-mails and legal pages.
- The browser's language decides at first, English otherwise. The choice can be changed in the settings.
- Jokes are written for each language, not translated word for word. A test fails when a text is missing in either language.
- Code, comments, branches, commits, PRs and docs are in English only.

## Accounts, safety and privacy **(Claude's call)**

- Play at once, no form. A guest account is tied to the device and deleted after 30 days without a visit.
- Guests play duels against fictional players only. These do not count for the ranking, and guests cannot be challenged. The home screen invites them to sign up to enter the ranking.
- An e-mail address and a password make the account permanent, with all progress kept. They are required to enter the ranking and to join or create a club.
- Address confirmation and password reset by e-mail, through an SMTP server set by environment variables. Tests and development use a fake mailer.
- The server decides everything: the interface only sends intentions. Rate limits per account and per address.
- Coins and stars: every movement is written to a ledger, in the same transaction as its effect.
- Nicknames and club names: a list of refused words in both languages, a report button, and admin commands to rename or suspend.
- No trackers. Account deletion from the settings.

## Technical base and method

Taken from Steam Promo Tracker (public repository `AtiCommunity/application_steampromotracker`) and adapted. Its structure and conventions are reused, and its code only where it fits.

- npm monorepo: `server/` (Fastify, PostgreSQL 18, plain SQL, numbered migrations) and `web/` (React, Vite), TypeScript everywhere, Node 26. Game rules live in a folder with no database or network access. Game content lives in files separate from code.
- Docker Compose with Caddy, so that Antoine can host the game. Claude develops and tests in its own environment only and deploys nothing.
- **CI**: the organization's (`AtiCommunity/shared-workflows`), already enforced on this repository. It picks up the root scripts `typecheck`, `test:all`, `build` and `e2e`.
- **Releases**: release-please through the shared workflow, starting at `0.1.0`.
- Conventional Commits for commits and PR titles, one `type/description` branch and one PR per change, draft until CI is green. Nothing is merged without Antoine's agreement, release PRs included.
- Test-driven development. A demo mode with fictional data lets anyone try the game without waiting for real kick-off times.
- AGPL-3.0 license.

## Build order

Each step delivers something playable or testable, split into small PRs.

1. **Foundation**: repository, releases, `CLAUDE.md`, empty but tested server and site, both languages.
2. **Character**: style choice, creation, guest then permanent account.
3. **Progress**: energy, jobs, training, shop, wardrobe, popularity.
4. **Duels**: match engine, reports, rating, player ranking, rival, seasons, fictional players.
5. **Clubs**: creation, members, donations, upgrades, line-up.
6. **Club matches**: schedule, game-run clubs, unfolding reports, club ranking.
7. **Loyalty**: daily login, stars, physio, item of the week, season rewards.
8. **Opening**: reports, administration, hosting guide, full tests on phones.

## Left to the builder

Exact economy values (within the limits above), texts and items, database schema, API shape, animations, fine screen layout.

## Still open, not blocking

Selling purely decorative items later. Nothing in this version prepares or prevents it.
