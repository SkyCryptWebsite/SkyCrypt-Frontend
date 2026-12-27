# syntax=docker/dockerfile:1

FROM node:26-alpine AS pnpm
COPY --from=ghcr.io/pnpm/pnpm:12-alpine /opt/pnpm /opt/pnpm
RUN for bin in pnpm pn pnpx pnx; do ln -s "/opt/pnpm/$bin" "/usr/local/bin/$bin"; done

WORKDIR /app

FROM pnpm AS builder

ARG PUBLIC_COMMIT_HASH=0000000
ARG PUBLIC_RELEASE_CHANNEL=stable
ARG PUBLIC_SERVER_API_URL=http://localhost:8080/api/
ARG ORIGIN=http://localhost:5173

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

RUN pnpm install --frozen-lockfile
COPY .env.example .env

COPY . .

RUN pnpm run prepare
RUN --mount=type=secret,id=maintenance_bypass,env=MAINTENANCE_BYPASS_TOKEN pnpm run build

FROM pnpm AS prod-deps

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

RUN pnpm install --frozen-lockfile --prod

FROM node:26-alpine AS runtime

WORKDIR /app

ENV NODE_ENV=production
# Docker kills the container 10 seconds after asking it to stop, and live streams stay open until this closes them.
ENV SHUTDOWN_TIMEOUT=5

ARG ORIGIN=http://localhost:5173
ENV ORIGIN=$ORIGIN

COPY --from=builder --chown=node:node /app/build ./build
COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/static ./static
COPY --from=builder --chown=node:node /app/drizzle ./drizzle
COPY --chown=node:node package.json ./

EXPOSE 3000

USER node

# A deploy keeps the old container until this passes, so visitors never reach one that is still migrating.
HEALTHCHECK --start-period=5m --start-interval=1s --interval=30s --timeout=10s --retries=5 \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/_app/version.json || exit 1

CMD ["node", "./build"]
