FROM oven/bun:1.3.11 AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production --ignore-scripts
COPY src/ src/
# Playwright loads browser metadata relative to its installed package.
RUN bun build ./src/index.ts --target=node --packages=external --outfile=server.js

# Keep this tag in sync with playwright-core in bun.lock.
FROM mcr.microsoft.com/playwright:v1.51.0-noble
WORKDIR /app
COPY --from=build /app/package.json /app/server.js ./
COPY --from=build /app/node_modules ./node_modules
RUN node -e "require('node:fs').accessSync(require('playwright-core').chromium.executablePath())"
USER pwuser
ENTRYPOINT ["node", "server.js"]
