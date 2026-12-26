ARG PLAYWRIGHT_VERSION=1.66.1
FROM oven/bun:1.3.11 AS build
WORKDIR /app
COPY --chmod=0644 package.json bun.lock ./
RUN bun install --frozen-lockfile --production --ignore-scripts
COPY src/ src/
ARG PLAYWRIGHT_VERSION
# Keep the installed driver and the browser image on exactly the same version.
RUN test "$(bun -p "require('playwright-core/package.json').version")" = "$PLAYWRIGHT_VERSION" \
    && mkdir -p /runtime \
    && bun build ./src/index.ts --target=node --packages=external --outfile=/runtime/server.js \
    && mv package.json node_modules /runtime/

FROM mcr.microsoft.com/playwright:v${PLAYWRIGHT_VERSION}-noble
COPY --from=build /runtime/ /app/
USER pwuser
ENTRYPOINT ["node", "/app/server.js"]
