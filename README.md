# Stadium Legends

A humorous football career game for the browser, in English and French. Start on the bench, train your player, buy gear no serious footballer would wear, join a club and climb two rankings: best players and best clubs.

The game is under construction: only its technical base exists so far.

Stadium Legends is an independent game. It uses no real player, club or brand, and is not affiliated with any other game.

## Run it locally

You need Node 26 and a PostgreSQL 18 database.

```sh
npm ci
npm run build
export DATABASE_URL=postgres://localhost:5432/stadium
export BASE_URL=http://localhost:3000
npm start
```

The game is then at <http://localhost:3000>. While working on the site, also run `npm run dev -w @stadium/web` and use the address it prints.

## Documentation

- [Hosting guide](docs/hosting.md)
- [Design of the first version](docs/superpowers/specs/2027-01-01-stadium-legends-design.md)

## License

[GNU Affero General Public License v3.0](LICENSE) (`AGPL-3.0-only`).
