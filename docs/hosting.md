# Hosting Stadium Legends

Run every command in the project folder. If Docker requires `sudo`, put it in front.

## Requirements

- Docker with Compose.
- A domain name whose DNS record points to the machine.
- Ports 80 and 443 free and open. Caddy gets the HTTPS certificate by itself.
- 2 processor cores, 4 GB of memory and 20 GB of disk are a comfortable start. This is an estimate, based on this test: 500 players acting during a kick-off used less than a fifth of one core and about 200 MB of memory for the game server. Most answers took a few milliseconds. When all 500 asked for the result within 0.3 seconds, the slowest waited less than a second. The test left out Caddy, encryption and the network.

## First start

1. Create the `.env` file with a random database password:

   ```sh
   (umask 077; sed "s/^POSTGRES_PASSWORD=$/&$(openssl rand -hex 32)/" .env.example > .env)
   ```

2. Open `.env` and fill in `SITE_ADDRESS` (`game.example.com`) and `BASE_URL` (`https://game.example.com`).
3. Start the game:

   ```sh
   docker compose up -d --build --wait
   ```

4. Check that `https://game.example.com/api/health` answers `"status":"ok"`.

To try it on your own computer, use `SITE_ADDRESS=localhost` and `BASE_URL=https://localhost`. The browser then warns about the certificate, because only Caddy knows it.

Keep `.env` private. The password is written into the database on the first start: changing it in `.env` later locks the server out.

## Mail

Guests can play without any mail server. To let them keep their player with an address and a password, the game has to send e-mails. Create an account at any mail provider that offers SMTP, then fill in `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` and `MAIL_FROM` in `.env`. Set `SMTP_PORT` only when the provider does not use 465. The connection is always encrypted.

Apply the change with `docker compose up -d --wait`. If a player receives nothing, look for `mail not sent` in the logs.

## Legal pages

The game has a legal notice (`/legal`) and a privacy page (`/privacy`). Before you open it to the public, fill in these lines of `.env`. Until then, the pages say that the information is missing, and the server repeats it in its log at each start.

- `LEGAL_HOST`: name, address and telephone number of the company that hosts the server.
- `LEGAL_PUBLISHER`: your name, address and telephone number. French law (article 1-1 of the law of 21 June 2004) lets an individual who does not publish for a living leave it empty, **on condition of having given these details to the host**.
- `CONTACT_EMAIL`: an address you read, for questions and for requests about personal data.

Written in French law and never read by a lawyer, the privacy page describes this installation as it is: no tracker, logs as set in `compose.yaml`. It is your job to keep it true if you add something, such as visitor statistics or a host or mail provider outside the European Union, which the page would have to mention. Delete old backups: the page says that newer ones replace them.

## Moderation

Players can report an offensive nickname or club name, or one that is a real person, club or brand, a message in the chat of their club, and a letter they received. Decisions are taken on the server, in the folder of the game:

```sh
docker compose exec server node src/admin.ts reports
```

| Command | What it does |
| --- | --- |
| `reports` | Open reports, the most frequent first, each with a number. |
| `dismiss 12` | Closes the reports about the same name or message as report 12. It stays. |
| `delete-message 12` | Removes the message of report 12 from the chat of its club, or the letter from the box of its reader. |
| `rename-player "Old name" "New name"` | Also in past matches. |
| `clear-words "Name"` | Removes what a player says about themselves, shown in their notebook. |
| `rename-club "Old name" "New name"` | Clubs run by players only. Also in past matches, seasons and trophies. |
| `clear-club-words "Name"` | Removes what a club says about itself, shown above its ground. |
| `suspend "Name" 7` | For 7 days, the player with an account can only log out or delete it, and leaves the rankings. |
| `restore "Name"` | Ends a suspension early. |
| `delete-guest "Name"` | Deletes a player without an account, **for good**: suspending a guest would be useless. |

Without a command, `admin.ts` lists them. Renaming, clearing, suspending and deleting close the reports about the player or the club. Suspending and deleting also close those about the messages of the player.

With `SMTP_HOST` and `CONTACT_EMAIL` filled in, the server writes to `CONTACT_EMAIL` when there are new reports, once a day at most.

Decisions are kept for a year in the table `admin_log`.

## Update

Make a backup first, then:

```sh
git pull --ff-only
docker compose up -d --build --wait
```

The server updates the database by itself. An older version of the game refuses a newer database. To go back, run `git checkout` with the previous version, `docker compose build`, then [restore](#restore) the backup made before the update. `git checkout main` comes back to the latest version.

From time to time, `docker image prune` deletes the images that updates leave behind.

## Backup

```sh
(umask 077; docker compose exec -T db pg_dump -U stadium -d stadium -Fc > "stadium-$(date +%F).dump")
```

Copy the file to another machine.

### Every night

`deploy/backup.sh` writes the backup of the day in `backups/`, then deletes those older than two weeks. If it fails, it keeps the older ones and says why. Add it to the tasks of a user who can run Docker, with `crontab -e`:

```cron
17 3 * * * /path/to/the/game/deploy/backup.sh >> /path/to/the/game/backups/log.txt 2>&1
```

Run it once by hand first: this also creates the folder.

A backup on the same machine is lost with it. From **another** machine, fetch the folder every day, and delete old copies there too, as the privacy page promises:

```sh
rsync -a user@game.example.com:/path/to/the/game/backups/ stadium-backups/
find stadium-backups -name 'stadium-*.dump' -mtime +13 -delete
```

Try a [restore](#restore) before the opening, then from time to time: a backup nobody has restored proves nothing.

## Restore

This replaces the current database with the backup. On a new machine, do the [first start](#first-start) before.

```sh
docker compose stop server
docker compose exec -T db dropdb -U stadium --force stadium
docker compose exec -T db createdb -U stadium stadium
docker compose exec -T db pg_restore -U stadium -d stadium --exit-on-error < stadium-2027-01-31.dump
docker compose up -d --wait
```

## Private test instance

A second copy of the game, to try `main` or a branch without touching the real one. It has its own folder, database and image, and only your own devices can open it, through [Tailscale](https://tailscale.com) (free for personal use). It also works on a machine where the real game does not run.

1. Install Tailscale on the machine and on your phone or computer, with the same account. In the [DNS page](https://login.tailscale.com/admin/dns) of its console, turn on **MagicDNS**, then **Enable HTTPS**. The full name of the machine looks like `machine.tailnet.ts.net`. Names of machines with a certificate are published in a public register: choose a neutral one.
2. Get a second copy of the project, next to the real one:

   ```sh
   cd ~
   git clone https://github.com/AtiCommunity/application_stadiumlegends.git stadium-test
   cd stadium-test
   ```

3. Create its `.env`. The first two lines keep it apart from the real game: write them before any `docker compose` command.

   ```sh
   (umask 077
   printf 'COMPOSE_PROJECT_NAME=stadium-test\nCOMPOSE_FILE=compose.yaml:compose.test.yaml\n' > .env
   sed "s/^POSTGRES_PASSWORD=$/&$(openssl rand -hex 32)/" .env.example >> .env)
   ```

4. Open `.env` and fill in `SITE_ADDRESS` (`machine.tailnet.ts.net`) and `BASE_URL` (`https://machine.tailnet.ts.net`).
5. Check that `docker compose config --images` shows `stadium-legends-server-test`. Without `-test`, stop: the first two lines are missing.
6. Start it, then open it to your devices:

   ```sh
   docker compose up -d --build --wait
   sudo tailscale serve --bg --https=443 http://127.0.0.1:3001
   ```

The game answers at `https://machine.tailnet.ts.net` on any device connected to Tailscale, and nowhere else. The first certificate can take a minute.

If port 443 is already taken on the machine, use another one: `sudo tailscale serve --bg --https=8443 http://127.0.0.1:3001`, then add `:8443` at the end of `BASE_URL` and run `docker compose up -d --wait`.

### On the local network

Without `tailscale serve`, the devices of the same local network, or of the same VPN such as Hamachi, can open the game directly. In `.env`, with the address of the machine on that network:

```sh
TEST_LISTEN=0.0.0.0
SITE_ADDRESS=192.168.1.20
BASE_URL=http://192.168.1.20:3001
```

Then run `docker compose up -d --wait` and open exactly the address in `BASE_URL`. From any other one, `localhost` included, the pages show but the game refuses every action.

Do this on a machine at home only, never on a rented server: port 3001 would be open to the whole Internet, as Docker goes around the usual firewalls. On a local network nothing is encrypted either, so choose a password that you use nowhere else. The real game still requires `https://`.

### Shortcuts of the test mode

`compose.test.yaml` sets `TEST_MODE=1`. Every screen of a player then has a flask at the top left, **Test mode**. It opens a window whose buttons change the game at once, in four tabs:

- **Gains**: coins, stars, skills, skills with the popularity that usually comes with them, or popularity levels, each in three amounts.
- **Player**: finish the activity under way, start a new day, fill or empty the energy, get the spin of the seventh day, get other items in the shops, or receive a legendary item.
- **Club**: play a friendly, play a round of every league (only this one counts in the club tables), end the season, or raise each upgrade of the club by ten levels.
- **Other**: open the latest e-mail, or start again as a new player, after a confirmation. The club then loses its money, upgrades and tactic too, for all its members. A second button, apart, brings the whole server back to its first day for everyone: progress, clubs, leagues, matches, rankings and the characters of the game. Accounts, looks, clubs and their members, letters and chats stay.

The window stays open until its cross, its flask or Escape is pressed, and its header moves it. All the other rules are those of the real game.

No mail server is needed: without the `SMTP_` settings, the game keeps its latest e-mail instead of sending it, and **Latest e-mail** follows its link. To sign up, use any address (`me@test.example`), then that button. Anyone who can reach the instance can open that e-mail, so keep it private.

A database belongs to one mode for ever: the server refuses to start the test mode on a database with real players, and the real game on a database of the test mode.

### Another version, or none

To try another version, in this folder:

```sh
git fetch
git switch main    # or the name of a branch
git pull --ff-only
docker compose up -d --build --wait
```

A branch may leave a database that other versions refuse. To start again from nothing, **in the test folder only**, run `docker compose down --volumes`, then start it again: this deletes every player of the test.

To remove it: `sudo tailscale serve --https=443 off`, then `docker compose down --volumes`.

## Logs

```sh
docker compose logs --tail 100 server
```

Logs keep the last 30 MB of each service.

## What to watch

- **The game answers**: have a monitoring service, on another machine, open `https://game.example.com/api/health` every few minutes. It answers 503 when the database is down.
- **The disk**: `df -h` and `docker system df`. A full disk stops the database. Backups take the most room in the long run.
- **Errors**: this should print nothing.

  ```sh
  docker compose logs --since 24h server | grep '"level":50'
  ```

- **Kick-offs**: four lines a day.

  ```sh
  docker compose logs --since 24h server | grep '"msg":"kick-off"'
  ```

- **Last night's backup**: `ls -l backups`, on both machines.
- **Security updates** of the machine, and once a month `docker compose pull db caddy`, `docker compose build --pull server`, then `docker compose up -d --wait`. Make a backup first.

## After an attack

If you think that someone got into the machine or the database:

1. Close the game: `docker compose stop caddy`. Nobody reaches it any more, and nothing is lost.
2. Keep the evidence, before anything else changes:

   ```sh
   (umask 077; docker compose logs --no-color --timestamps > "attack-$(date +%F).txt")
   (umask 077; docker compose exec -T db pg_dump -U stadium -d stadium -Fc > "attack-$(date +%F).dump")
   ```

   Do not use `deploy/backup.sh` here: it would replace the backup of the night, perhaps the last clean one. Copy both to another machine, next to the older backups.
3. Find the way in and close it. If someone got into the machine itself, do not repair it: install a new one, and restore a backup made before the attack.
4. Change the password of the database, and log everybody out:

   ```sh
   new=$(openssl rand -hex 32)
   docker compose exec -T db psql -U stadium -d stadium -c "ALTER USER stadium PASSWORD '$new'" -c "DELETE FROM sessions" -c "DELETE FROM tokens"
   sed -i "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$new/" .env
   docker compose up -d --wait
   ```

   This also opens the game again. **Guests lose their player**: without an account, nothing but their browser knew them. Change the password of the mail server too, at your mail provider, then in `.env`.
5. If personal data leaked (addresses, passwords even though they are stored hashed), European law gives you **72 hours** to tell the authority, in France the [CNIL](https://www.cnil.fr/fr/notifier-une-violation-de-donnees-personnelles), unless players risk nothing. If they risk a lot, tell them as well.

## Opening day

Before:

- [ ] `https://game.example.com/api/health` answers `"status":"ok"`, without any certificate warning.
- [ ] The log of the last start has no line about mail or legal pages: `docker compose logs server | grep '"level":40'`.
- [ ] `/legal` and `/privacy` show the right information, and a message sent to `CONTACT_EMAIL` arrives.
- [ ] A real account works from end to end: create a player, sign up, open the link received, log out, forget the password, log in. Look in the spam folder.
- [ ] The game has been tried on a real iPhone and a real Android phone, also from the home screen.
- [ ] A backup has been made by the nightly task, copied to another machine, and restored once.
- [ ] The monitoring service sends its alert: try it with `docker compose stop caddy`, then `docker compose start caddy`.
- [ ] `docker compose exec server node src/admin.ts reports` answers.
- [ ] `TEST_MODE` is nowhere: the game shows no "Test mode" panel.

The first week:

- [ ] Look at the errors, the kick-offs and the disk every day.
- [ ] Read the reports every day.
- [ ] On the Monday after the first four weeks, check that the new season has started.
