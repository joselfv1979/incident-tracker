# syntax=docker/dockerfile:1

# ---- Build the application ---------------------------------------------------------------
FROM node:25-slim AS build
WORKDIR /app

# The pnpm version is pinned in package.json ("packageManager")
RUN corepack enable

# The dependencies first: this layer is reused while the lockfile does not change.
# pnpm-workspace.yaml and .npmrc are copied when they exist (they hold the pnpm settings).
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml* .npmrc* ./
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

COPY . .
# The API is called with relative URLs (/api/...): no address is built into the application
RUN pnpm build

# ---- Serve it with Caddy -----------------------------------------------------------------
# Caddy serves the files, proxies /api to the backend and gets the HTTPS certificate by itself
FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv

EXPOSE 80 443
