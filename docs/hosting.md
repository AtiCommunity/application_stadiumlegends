# Hosting Stadium Legends

Run every command in the project folder. If Docker requires `sudo`, put it in front.

## Requirements

- Docker with Compose.
- A domain name whose DNS record points to the machine.
- Ports 80 and 443 free and open. Caddy gets the HTTPS certificate by itself.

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

## Update

Make a backup first, then:

```sh
git pull --ff-only
docker compose up -d --build --wait
```

The server updates the database by itself. An older version of the game refuses a newer database: to go back, restore the backup made before the update.

## Backup

```sh
(umask 077; docker compose exec -T db pg_dump -U stadium -d stadium -Fc > "stadium-$(date +%F).dump")
```

Copy the file to another machine.

## Restore

This replaces the current database with the backup.

```sh
docker compose stop server
docker compose exec -T db dropdb -U stadium --force stadium
docker compose exec -T db createdb -U stadium stadium
docker compose exec -T db pg_restore -U stadium -d stadium --exit-on-error < stadium-2027-01-31.dump
docker compose up -d --wait
```

## Logs

```sh
docker compose logs --tail 100 server
```
