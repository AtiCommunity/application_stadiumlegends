# Stadium Legends: first version design

Status: waiting for Antoine's approval. Points marked **(Claude's call)** were not decided by Antoine and can be changed.

## Intent

A humorous football game in the spirit of "Soccer Star, le jeu de foot délirant" (Playa Games), for a wide audience. You improve one player with absurd gear and training, and watch them climb the rankings.

What brought Antoine back to the original every day: "the urge to improve the character to climb the ranking". The first version has to get this right before anything else.

## Goals

- Create a player, get hired by a first club and watch a first friendly match in under three minutes.
- Ten minutes a day are enough to progress, and every visit shows visible progress.
- Two rankings given equal prominence: best players and best clubs.
- Humour everywhere: items, odd jobs, match reports, even error messages.
- The game feels alive from day one, even with few sign-ups.
- Everything the player sees is available in English and in French.

## Non-goals for this version

Payments, app stores, chat between clubs or private messages, languages other than English and French, notifications, paid transfers between clubs, matches steered live by the player, going live (Antoine handles hosting).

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
- **Nationality**: one of 197 countries, shown with its flag. Chosen at creation, where the country of the browser's language is already selected. Free to change at any time. Players from before it was asked have none until they choose.
- **Position**: goalkeeper, defender, midfielder, forward. Can change at any time, except for a match that has already started.
- **Five skills per position (chosen by Antoine)**, each with its weight **(Claude's call)**:

| Position | | | | | |
|---|---|---|---|---|---|
| Goalkeeper | Long shots 5 | Close shots 15 | Clearances 10 | Reflexes 50 | Stamina 20 |
| Defender | Passing 15 | Dribbling 5 | Tackling 45 | Interceptions 15 | Stamina 20 |
| Midfielder | Shooting 15 | Dribbling 5 | Passing 40 | Interceptions 15 | Stamina 25 |
| Forward | Shooting 50 | Dribbling 5 | Heading 15 | Sprint 10 | Stamina 20 |

A player keeps the points of every skill. Those shared by two positions, such as dribbling, follow from one to the other; the others start at 10 and are found again on the way back. Gear and food improve a skill of the position played: what helps the shooting of a forward helps the dribbling of a defender.

The bar of a skill is green up to 99, then starts again above itself: yellow from 100, orange from 1,000, red from 10,000 (asked by Antoine). The lighter end is what the gear adds.

**Talent** is the player's total score: the sum of the five skills, weighted by position (weight x skill / 20, so that five equal skills give their plain sum). It counts training and gear. Every training session and every better item raises it. Dishes count too, for good. Drinks help in matches but do not count in the rankings. "Strength" below means talent plus the bonus of a drink.

## A player's day

Game time is Paris time. The day changes at 04:00.

- **Energy**: at most 100. As in the original, 100 a day come back little by little (4.17 an hour), only while the player neither works nor trains. The physio restores 25 for 1 star, at most ten times a day as in the original.
- **Odd jobs**: one ridiculous offer at a time, with its pay per hour; the next one comes once it is started. As in the original, the player chooses how long to work, from 1 to 10 hours, and working costs no energy, but none comes back meanwhile: it is what to do once tired, or for the night. Each popularity level pays 12% more than the one before, nearly three times as much at level 10; each level above adds as much as the tenth did, so that coins do not run away. The club's manager adds to it. Each hour brings 1 popularity. As in the original, clothes can be won at work: a 2% chance for each hour, for an item sold for coins at the player's level, which goes to the locker.
- **Training**: a choice of three skills out of the five of the position, drawn again each time a training starts. As in the original, each offer has its own length (5, 10, 15 or 20 minutes), takes one energy a minute (two for stamina) and pays a few coins: 3 to 12 for a beginner, then more with popularity, half as fast as jobs. Energy limits them to a small part of what a night of work pays. Asked by Antoine: now and then, one offer also brings a star, shown before choosing. One set of offers out of ten has one, about three a week for a daily player; it waits until a training is finished, so that cancelling draws no other. It always succeeds. Ten energy give 5 points to a beginner, then fewer and fewer as the skill grows, even during one training, down to 2 from 30 on. There it stops falling, unlike the original, which ends at 100: no skill is ever finished. Playing every day takes the main skill to 1,000 in four to six months. The more energy a training takes, the more each energy gives, 2% per energy above ten: 20 minutes give 2.4 times as much as 10, and stamina, twice as tiring, gains more at a time. The club coach makes it less tiring without lowering the gain. Asked by Antoine: skills are whole numbers everywhere. A training gives whole points, at least one, and what is left over counts, unseen, for the next training of the same skill: the pace stays the same.
- **Combo**: each position has its own order of four skills, a loop that players find by trying and share with each other. Training the skill that follows the last one gives 10% more points than the one before, up to 50%. One of the three offers always continues the combo. Another choice or a job ends it.
- One activity at a time. It finishes even if the page is closed; its gains, fixed at that moment, wait for the player without expiring. Nothing new starts (job, training or physio) before they are collected; the energy of the physio is collected the same way. Energy comes back from the end of the activity. As in the original, it can be cancelled: it then gives nothing, a training also loses its energy and the combo.
- **Popularity**: earned by playing well in club matches and by working, never lost. Its levels unlock better paid jobs, new items and better food: a new level fills both shops at once with what it unlocks. It is separate from talent. Asked by Antoine, as in the original: there is always another level, each one longer to reach than the one before (about four months of daily play for level 20, ten for level 30).
- **Catch-up**: low skills grow much faster than high ones, which is enough for late players to close the gap.

**Active** means: visited in the last 7 days. An inactive player is not selected by their club, earns nothing and is hidden from the rankings until they come back. A club with no active member does not play.

All balance numbers live in one settings file. A test simulates 28 days of a committed player, an occasional one (every other day) and a late starter. It checks that all three progress every week, and that the committed player never exceeds twice the occasional one's talent.

## Gear, shop and stars

- **Seven slots**, shown on the player's sheet but not on the character, who wears the shirt of their club, so that gear never hides the chosen looks: head, shirt, shorts, socks, boots, gloves, accessory.
- Each item has a name, a funny line, a drawing, a required popularity level, a rarity (plain, dodgy, legendary) and a bonus to one or two skills of the position. Example: "Flipper boots: +6 Stamina. Deadly in the rain, ridiculous the rest of the time."
- **Shop**: as in the original, eight items specific to each player, paid in coins. Others come every ten hours, or at once, free once a day and then for 1 star: then none of the present ones, as long as enough are left. What is bought, here or at the snack bar, leaves its place empty until then. An item is worn as soon as it is bought, and the one it replaces goes back to the locker. Resale at 30% of the price. **Asked by Antoine**: legendary items come among the others, without a place of their own. About one selection in seven has one, of the player's level and not owned yet, for 8 stars. It is sold back like the others, for 30% of what a plain item of the level it has grown to costs, in coins and never in stars, after a second question.
- **No last item**: popularity has no maximum, and neither has the gear. Ten popularity levels after its first one, an item comes back better, under the same name with +1, then +2, and so on: its bonus is the one of its new level: 20 points at level 10, 80 at level 20, 180 at level 30. Skills grow at that pace too, so that the gear of a player who keeps buying stays between a tenth and a quarter of their talent. Above level 10 its price follows the pay of jobs: an item of the player's level always costs about 21 hours of work. These numbers are ours.
- **Legendary items grow with their owner** (asked by Antoine): at any popularity level they improve all five skills, by as much talent as the best item of their slot would give at exactly that level, plus 25%. They beat everything on offer for their slot, in every position, for life, and still cost 8 stars. Seven of them take months of stars, and stay below half of the talent of a player who trains. These numbers are ours.
- **Strength shows** (asked by Antoine): the more points an item gives, the more powerful it looks. Levels 1 to 3 are stained and attract flies, 4 to 10 are clean. Then, each time it comes back: bronze (+1), silver with a gem (+2), solid gold with a crown (+3), diamond with wings (+4 to +6), and from outer space (+7 and above). Legendary items keep their own drawing at any level, with a crown and golden wings, on a burst of red and gold. The name says it, and each finish has its own line for each slot. Dishes follow the same rule, with a line for each finish and skill. The drinks for jobs and trainings are stained in their weak version and shine in their strong one; those for matches have a single strength, and a single look.
- **Snack bar**, as in the original: eight products of the player's level, renewed every ten hours, free once a day or for 1 star, separately from the shop.
  - A **dish** gives 1 point to its skill for good, 2 from popularity level 4, where the better dishes and drinks take the place of the plain ones. Every point bought in a skill makes the next one 15% dearer. Above level 10 the dishes come back better like the items: 5 points at level 14, 14 at level 24, 29 at level 34. Their price follows the pay of jobs, and what was eaten before counts for less, so that they stay worth buying: about a tenth of the talent of a player who keeps eating.
  - A **drink** lasts 7 days, as in the original: a skill 10% higher in matches, jobs that pay 30% more (50% from level 4), or jobs and trainings 15% shorter (30%). One of each kind at a time.
- **Starting catalogue**: 56 items (per slot: 7 sold for coins and 1 legendary), 10 dishes, 9 drinks, 20 odd jobs.
- **Stars** are never sold. They pay for the physio, for another selection in the shop or the snack bar, for legendary items (8 stars), and for the upper levels of the club's upgrades. The 7 legendary items are the best of their slot, whatever the level.

| Source of stars | Reward |
|---|---|
| 6th, then 7th day in a row | 1, then 2 |
| 3rd training finished on the same day, as in the original | 1 |
| Season end, top 10% of the players who arrived that season | 3 |
| Season end, top three of the overall player ranking | 5 |
| Season end, active members of a promoted club | 3 |
| Season end, active members of the top league's champion | 5 |

**Daily gift**: a page of its own, with the seven days and a wheel. Each day gives one spin, days 6 and 7 also give 1 and 2 stars, then back to day 1. A day without a spin goes back to day 1. The wheel holds coins, a dish, a drink, popularity, a star, something to wear and, rarely, a legendary item; coins, dishes and clothes follow the popularity level. Each part of the wheel is as large as its chance, and the chances are written on the page. The server draws the prize, and a spin is never sold. Asked by Antoine.

## The record

Every finished match, friendlies included, stays in the record of its players once the match itself is deleted: won, drawn, lost, and figures told by position. Goalkeeper: saves and clean sheets. Defender: attacks stopped and clean sheets. Midfielder and forward: goals and shots. The public profile shows it all; the player's own notebook sums up the matches and leads there.

## The player ranking

There are no duels: a midfielder against a goalkeeper makes little sense, and no trace of duels was found in the original. Old player posts do mention a total score per player, called talent.

- **Overall**: every registered active player, by talent. Equal talent: higher popularity first. It is never reset.
- **My season**: the same score, only among players who arrived during the same season, and the fictional ones, who belong to every season. Without them, a newcomer has a ranking they can win.
- **My country**: the same score, only among players of one nationality. Fictional players have one too, three times out of four among the usual countries of `server/src/content/names.ts`. It opens on the country of the player, and every country that has a ranked player can be read. It brings no reward, since the nationality is free to change.
- **Show game characters**: a checkbox above every ranking, checked at first and remembered by the browser. Unchecked, real players are ranked between themselves, without the change of the day, and the ranking of the clubs only keeps those with a real member.
- All of them update as soon as the talent changes.
- **Rival**: the player just above, with the gap to close.
- The home screen shows the rank, its change since yesterday and the rival.
- Changing position recomputes the talent with the skills and the weights of the new one.

## Clubs

- On arrival, a **game-run club hires the player** right after creation, so that they play the same day. Game-run clubs of the lowest level hire newcomers by four, one club after another, so that nobody is alone and clubs without real members are left for those who found their own.
- The player can leave at any time, to create their own club, to join another one, or for none at all. Leaving this first club has no waiting time.
- **Without a club**, asked by Antoine: whoever leaves stays free until they choose again. Trainings, jobs, physio, shops, letters, gifts, profile and the ranking of players go on as before. They play no club match, have neither the bonuses nor the chat of a club, win nothing with one at the end of a season, and wear a plain shirt without a number. Who is excluded, or whose club closes, did not choose to leave: a game-run club hires them.
- The first club a player creates is free; the next ones cost about three days of coins. A club has a unique name, a crest made from provided shapes, and at most 18 members. It is removed after 14 days without an active member.
- Open clubs are joined directly, closed clubs on request. At most one club per player, and a 24-hour wait after leaving before joining or creating another (except for the first club).
- **Roles**: one president, captains, members. President and captains accept requests and set the line-up. Only the president appoints, excludes and spends the club's money. A president absent for 14 days is replaced by the longest-standing active captain, otherwise member.
- **Shirt**: a club run by players designs its own, with a pattern and two colours; until then it wears the colours of its crest. The president changes it, and so do the members the president allows. All its players wear it, on every screen and in matches. Two sides in the same colour: the visitors change.
- **Shirt number**: each member has one of their own in the club, from 1 to 99, shown on every shirt. Whoever arrives gets that of their position in the 4-3-3 when it is free (1 for a goalkeeper, 9 to 11 for a forward), otherwise the lowest one from 12 on, and a new one with each change of club. In a match, players of the game wear the number of their place, never that of a member.
- **Chat**: the members of a club write to each other, in a window above the club screen. 200 characters a message, ten a minute, without insults. Each member removes their own messages, the president and captains any. The last 50 are shown, and each is deleted after 30 days. Who leaves the club no longer reads it.
- **Donations**: coins into the club's account, no refund. Members can see who gave.
- **Three upgrades**, levels 0 to 100, a new look every 10 levels, with the effects of the original: stadium (the side is stronger at home), coach (trainings take less energy), manager (jobs pay more). The original has 50 levels worth 1%, 1% and 2% each; ours are worth half as much, so that the last one brings the same. As in the original, the upper half also costs stars, which the members give: 1 for each level from 51 to 60, 2 from 61 to 70, up to 5 from 91 to 100.
- **Line-up**: 1 goalkeeper and ten players in the formation that president and captains choose: 5-4-1, 5-3-2, 4-5-1, 4-4-2, 4-3-3 (the usual one, and that of game-run clubs), 3-5-2 or 3-4-3. Compared with 4-3-3, each defender more or less changes what stops an attack by 5%, each midfielder how often the club attacks by 4%, each forward what beats the goalkeeper by 5%: between equals no formation is better than another, it has to suit the members. Places are filled automatically (best strength in each position), and editable by president and captains. A player out of position plays with their strength for that position.
- **Tactics**: president and captains also choose one among those that the coach knows: balanced; defensive from level 5 and attacking from level 10 (10% from attack to defence, or the other way round); possession from 20 (midfield +10%, defence and attack -5%); counter-attack from 30 (the opposite); total football from 50 (+2% everywhere, the only one that is better between equals). Game-run clubs stay balanced.
- **Playing style**, as in the original: each outfield player chooses on their own sheet how they pass (short, mixed, long) and tackle (soft, normal, hard). Long passes go past the defenders more often and miss more; short ones do the opposite. Hard tackles stop more attacks, and leave the goalkeeper alone when they fail; soft ones do the opposite. Every style is as good as another between equals.
- **Empty places** are filled by substitutes, always the same ones in a club, shown after its members with their number, position and talent, as in the line-up. They leave their place to any active member who takes it. Asked by Antoine: they grow with it. Each is worth half the talent of its best active member, gear included, and never less than a beginner. In a game-run club, half that talent is the least its fictional players are worth. A new member never makes the other substitutes weaker, and anyone with half the best talent strengthens the side at once.
- **Game-run clubs** are clearly marked and always open. A player who joins takes the place of a fictional player, is always selected, earns the same as anywhere else and can donate. A fictional president sets the line-up and buys the cheapest upgrade when the account allows it.

## Club matches, leagues and the club ranking

- Four matches a day, at 10:00, 14:00, 18:00 and 22:00. Nobody needs to be online.
- **Season** of 28 days, starting on a Monday at 04:00.
- **Leagues** of 16 clubs. Level 1 has one league, and each level below has twice as many as the one above. Each club meets the 15 others seven times: 105 league matches, ending on day 27. The remaining kick-offs are friendlies without points.
- 3 points for a win, 1 for a draw, 0 for a loss. Tie-break: goal difference, then goals scored.
- **Promotion and relegation**: the top two of each league go up, the bottom four of each league go down. The home screen and the league table show both zones.
- **Club ranking**: by league level, then points, then the tie-break. The screen opens on the club's own league, with the overall ranking one tap away.
- Every selected player earns coins and popularity, even after a defeat.
- At season end: rewards, trophies kept on profiles, promotions, then points back to zero. Skills, items, coins, stars and club upgrades are kept.
- **Filling the leagues**: the game starts with 3 leagues (levels 1 and 2), that is 48 game-run clubs of 11 fictional players. A new club takes the place, points included, of a game-run club without real members in the lowest level. When none is left there, a new lowest level opens, filled with game-run clubs. A removed club is replaced by a game-run one.
- Fictional players have strengths spread between 40% and 120% of the median of active players, higher in the upper leagues, and follow it every day. In a match they are as strong as they are shown, whoever they meet. Their name, in the rankings and in every squad, opens a profile like that of a real player, marked as a game character: the face they have in matches, their talent shared between five skills as equal as they can be, and the season of their club instead of a career. They appear in the rankings, clearly marked, but receive nothing: rewards go to real players only, and the 10% counts real players only.
- **Friendly for a star**, as in the original: on the page of another club, a member pays 1 star and their club meets it at once, at home. One a day for each club, and none while the player's own match is running. It pays the side that asked like any match; the other club plays as it is, without reward and without a trace in its records, so nobody can be paid, or disturbed, by someone else.
- **Welcome match**: once hired, the player immediately watches their new club play a friendly. It lasts a minute and a half.
- **Scenes of a match**: the players are lively, and the ball gets on. Each player has the ball for about two seconds and takes it 7 to 13% further, the pace measured in the original game. On the small pitch, as there, the ball goes on all at once, in 0.4 second, then rests; it reaches the goal with a shot, and after any shot, even a goal, the goalkeeper sends it past the middle, at 62% of the pitch. Duels last a little longer than the rest, to see who charges and who wins. What is far is reached by a long ball: a clearance of the goalkeeper, or a through ball before a shot. The scenery never stops. A replay starts at that pace, and twice as fast on request; live or not, the scene knows who attacks next and when: that side wins the ball just early enough to take it in one go from there to the goal, as in the original game. It gets the ball to that player in time, by a run, a duel or a pass. **The match is one single scene**: whoever has the ball stays on screen until they pass it, lose it or shoot, and the next one comes in from the side. Teammates pass the ball short, high or back; some passes are cut off. A long shot, a shot of a goalkeeper from home and a shot at an empty goal leave the player behind and cross the pitch with the scenery, and the other goalkeeper, if there is one, only shows up at the end; before a shot from home, the ball gets back to the goalkeeper in one flight. A header is thrown up and hit with the head. Names stand at the foot of its frame, below the players, the home side on the left and the other one on the right, so that they hide nobody. The ball, the players, the scenery and the small pitch start a passage exactly where the one before left them. Passages stretch or shrink a little to be on time, never cut; the final whistle waits for the end of the last moment. Only a new start or a jump back to live cuts, behind a short fade.

## The match

- A pure function computes the match from both sides and a seed: same input, same match.
- A match has 10 to 14 key moments. The weaker side keeps a chance: a team 20% stronger wins about 65% of matches (checked by simulation).
- **Each skill has its own effect** (asked by Antoine), in contests between the skill of one player and that of another. An attacker goes past an opponent by dribbling, by a run (sprint) or by a pass, more often what they do best; tackling stops dribbles and runs, interceptions stop passes. A shot is close or from far away (shooting), or a header (heading); the goalkeeper needs reflexes for all of them, and close shots or long shots for its kind. The passes and interceptions of the midfielders, and a little the passes and dribbles of the defenders and the clearances of the goalkeeper, decide who attacks. Stamina counts in everything, more and more until the last minute. The numbers are ours, chosen so that what each skill brings is close to its weight in the talent, which stays the summary for rankings and line-ups.
- **No role forbids an action** (asked by Antoine): everybody may attack, by every means, and any outfield player may stop an attack. What makes it hard is to beat the skills of the opponents one after the other: a forward meets one, a midfielder sometimes two, a defender up to three, and a goalkeeper who leaves the goal always three before the other goalkeeper. Forwards end two attacks out of three, midfielders one in five, defenders one in twelve, goalkeepers one in twenty-five. Whoever lacks a skill among the five of their position uses the closest of the five, without any penalty, or what they once learnt of it in another position if that is better. Players of the game have five equal skills.
- **The goalkeeper may go up the pitch**, dribble, pass and shoot, or shoot from home over everybody, with the clearances. Whoever stops them far from home often gets the next chance, in front of an empty goal. Between equals a goalkeeper scores once in about 35 matches. Only guarding the goal is reserved to the goalkeeper.
- Matches can end in a draw.
- **Report**: each key moment gives a funny line from templates, at least 12 per type of action and per language, never repeated within a match. Long shots, headers, shots from the other goal, empty goals and goalkeepers far from home have lines of their own. The match stores template references, not text, so each reader gets their own language. Each player gets a grade out of 10.
- **Fouls**, as in the original: some chances are free kicks, after a foul by a defender that has its own line, at least 12 per language. Hard tackles make more of them, soft ones fewer. A foul is a duel lost, and changes neither the chances nor the score.
- **Recap**, as in the original: possession, chances, shots on target, conversion and duels won by each side, scorers, best player, who won and who lost the most duels, and the duels of the reader. The engine plays 40 to 60 duels between the chances, attackers against defenders and midfielders against each other, by strength; they change neither the score nor the grades. Possession follows the midfield and the duels.
- A match unfolds over five minutes from kick-off; of what comes next, the server only sends who attacks and when, never how it ends. League tables update once it is over. Reports are kept 14 days.

## Screens

Home (character, energy, activity, rival, next match), Progress (jobs, training, physio), Shop and wardrobe, Club, Match report, Rankings, Public profile, Settings. Designed for phones first (320 px), then widened up to desktop.

**Laid out like the original game, asked by Antoine**: tools, the name of the game and the purse at the top; one scene in the middle; the energy and a row of round illustrated buttons at the bottom, without words, the running one carrying its time left. Each place has its own button, in the order Antoine gave: player, club, training, job agency, physio, shop, snack bar, rankings, mail.

**As little scrolling as possible, asked by Antoine**: the top and the buttons stay in place, and a player's screen fits between them, on a phone (390 x 664) as on a laptop (1366 x 650); `web/e2e/fit.spec.ts` checks it. What is long by nature (rankings, members, commentary, a full wardrobe) scrolls in its own panel. A very low window, such as a phone on its side, scrolls as a whole.

**The frame of the original, asked by Antoine**: every screen is played inside a goal, white posts and bar, in front of a sky, tall grass and a huge ball. The tools, the logo and the purse stay above the bar. Our own drawings.

**What an item is, asked by Antoine as in the original**: in the shop and the snack bar, a bubble next to the item tells its name, its effect and its cost. It shows under the mouse, and stays with its buttons once the item is pressed, which is the only way on a phone. The shelves take the room that the sheet below them used to take.

**From the shelf to the player, asked by Antoine**: an item dragged onto the player, or pressed twice in a row, is bought and worn, a dish or a drink is bought and swallowed. A legendary item, and a drink that would replace another, still ask first; what is too expensive says what is missing. A finger holds the item above itself, so that it stays in sight. The buttons of the bubble stay, for the keyboard.

**The locker above the shop, asked by Antoine**: in the shop, the locker opens as a window above the screen, to compare, wear, take off or sell without leaving. What is tried on and the chosen item are still there once it is closed.

**Visual style, chosen by Antoine**: "comic, big head". Thick ink of varying width, comic shading, bright colours, deadpan grotesque faces, a huge head on a small body. It keeps the feel of the original game; every drawing is original, layered SVG made for this game.

## Languages

- English and French from the first version, for the interface, items, jobs, reports, e-mails and legal pages.
- The browser's language decides at first, English otherwise. The choice can be changed in the settings.
- Jokes are written for each language, not translated word for word. A test fails when a text is missing in either language.
- Code, comments, branches, commits, PRs and docs are in English only.

## Accounts, safety and privacy **(Claude's call)**

- Play at once, no form. A guest account is tied to the device and deleted after 30 days without a visit.
- Guests can do everything a player does alone within a game-run club. They do not appear in the rankings. The home screen invites them to sign up to enter them.
- An e-mail address and a password make the account permanent, with all progress kept. They are required to appear in the rankings, and to create a club or join one run by players.
- Address confirmation and password reset by e-mail, through an SMTP server set by environment variables. Tests and development use a fake mailer.
- The server decides everything: the interface only sends intentions. Rate limits per account and per address.
- Coins and stars: every movement is written to a ledger, in the same transaction as its effect.
- Nicknames and club names: a list of refused words in both languages, a report button, also on each message of a club chat, and admin commands to rename or suspend.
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
4. **Match engine**: simulation, grades, reports in both languages, welcome match.
5. **Clubs**: creating, joining, roles, donations, upgrades, line-up, game-run clubs.
6. **Leagues and rankings**: kick-offs, seasons, promotion, club ranking, both player rankings, rival.
7. **Loyalty**: daily login, stars, physio, season rewards.
8. **Opening**: reports, administration, hosting guide, full tests on phones.

## Left to the builder

Exact economy values (within the limits above), texts and items, database schema, API shape, animations, fine screen layout.

## Still open, not blocking

Selling purely decorative items later. Nothing in this version prepares or prevents it.
