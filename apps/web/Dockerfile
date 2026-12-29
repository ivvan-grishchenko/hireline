# syntax=docker/dockerfile:1
# Production image for @hireline/web (deploy target: Railway).
#
# Build from the repository root (the monorepo context is required so the
# workspace package @hireline/contracts resolves into the Vite build):
#
#   docker build -f apps/web/Dockerfile -t hireline-web \
#     --build-arg VITE_API_URL=https://api.example.com .
#
# Toolchain is pinned to the versions in the root package.json
# (Node 24.21.0 / pnpm 12.31.0).

FROM node:24.21.0-alpine AS base
RUN corepack enable && corepack prepare pnpm@12.31.0 --activate
WORKDIR /app

# --- builder ---------------------------------------------------------------
FROM base AS builder
# Native build tooling for install scripts; discarded with this stage.
RUN apk add --no-cache python3 make g++

# Copy every workspace manifest first so `pnpm install` stays off the
# source layer cache.
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml turbo.json ./
COPY apps/web/package.json ./apps/web/package.json
COPY packages/contracts/package.json ./packages/contracts/package.json
COPY packages/database/package.json ./packages/database/package.json
COPY packages/generators/package.json ./packages/generators/package.json
COPY packages/oxlint-config/package.json ./packages/oxlint-config/package.json
COPY packages/typescript-config/package.json ./packages/typescript-config/package.json

RUN pnpm install --frozen-lockfile

# Copy the sources the web build needs. Turbo builds the workspace
# dependencies (@hireline/contracts, @hireline/database) in graph order
# via the `^build` dependsOn in turbo.json, then the web app itself —
# the trailing `...` means "this package plus its dependencies", so
# unrelated packages (e.g. @hireline/generators) are not built.
COPY apps/web ./apps/web
COPY packages/contracts ./packages/contracts
COPY packages/database ./packages/database
COPY packages/typescript-config ./packages/typescript-config

# Vite inlines VITE_API_URL (import.meta.env) at build time, so it must be a
# build arg — a runtime env var cannot rewrite the built bundle.
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL

RUN --mount=type=cache,target=/app/.turbo/cache \
  pnpm exec turbo run build --filter=@hireline/web...

# --- runtime ---------------------------------------------------------------
# The Nitro Vite plugin bundles the TanStack Start server and the client
# into apps/web/.output (public/ for static assets, server/index.mjs as a
# self-contained Node server listening on $PORT), so the runtime image
# needs no node_modules at all.
FROM node:24.21.0-alpine AS runtime
ENV NODE_ENV=production PORT=3001
RUN addgroup -S hireline && adduser -S hireline -G hireline
WORKDIR /app/apps/web

COPY --from=builder /app/apps/web/package.json ./package.json
COPY --from=builder /app/apps/web/.output ./.output

USER hireline
EXPOSE 3001
CMD ["node", ".output/server/index.mjs"]
