# Nothing but Docker has to be installed on the machine.
FROM node:26-slim AS base
ENV NPM_CONFIG_UPDATE_NOTIFIER=false
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY web/package.json web/

# The site is built apart: its tools stay out of the server image.
FROM base AS web-build
RUN npm ci
COPY web web
# What the site shares with the server.
COPY server/src/api.ts server/src/look.ts server/src/
COPY server/src/game/club.ts server/src/game/daily.ts server/src/game/day.ts server/src/game/energy.ts server/src/game/food.ts server/src/game/formation.ts server/src/game/gear.ts server/src/game/jobs.ts server/src/game/physio.ts server/src/game/random.ts server/src/game/settings.ts server/src/game/shop.ts server/src/game/skills.ts server/src/game/styles.ts server/src/game/tactics.ts server/src/game/
COPY server/src/content/clubs.ts server/src/content/countries.ts server/src/content/foods.ts server/src/content/items.ts server/src/content/jobs.ts server/src/content/
RUN npm run build -w @stadium/web

FROM base AS server
ENV NODE_ENV=production
RUN npm ci --omit=dev -w @stadium/server
COPY server/src server/src
COPY --from=web-build /app/web/dist web/dist
# File permissions are copied as they are on the machine: "node" must be able to read everything.
RUN chmod -R a+rX /app/package.json /app/package-lock.json /app/server /app/web
WORKDIR /app/server
# The "node" user, by number so that any host can check that it is not root.
USER 1000:1000
HEALTHCHECK --interval=10s --timeout=5s --start-period=30s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "src/main.ts"]
