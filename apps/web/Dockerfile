# syntax=docker/dockerfile:1
# Production image for @hireline/web (deploy target: Railway).
#
# Build from the repository root (the monorepo context is required so the
# workspace package @hireline/contracts resolves into the Vite build):
#
#   docker build -f apps/web/Dockerfile -t hireline-web .
#
# Toolchain is pinned to the versions in the root package.json
# (Node 24.21.0 / pnpm 12.29.0, see BEN-79).

FROM node:24.21.0-alpine AS base
RUN corepack enable && corepack prepare pnpm@12.29.0 --activate
WORKDIR /app

# --- builder ---------------------------------------------------------------
FROM base AS builder
# Native build tooling for install scripts; discarded with this stage.
RUN apk add --no-cache python3 make g++

# Copy every workspace manifest first so `pnpm install` stays off the
# source layer cache.
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/server/package.json ./apps/server/package.json
COPY apps/web/package.json ./apps/web/package.json
COPY packages/contracts/package.json ./packages/contracts/package.json
COPY packages/database/package.json ./packages/database/package.json
COPY packages/generators/package.json ./packages/generators/package.json
COPY packages/oxlint-config/package.json ./packages/oxlint-config/package.json
COPY packages/typescript-config/package.json ./packages/typescript-config/package.json

RUN pnpm install --frozen-lockfile

# Copy the sources the web build needs, then build the workspace
# dependencies first (the web build imports their dist output).
COPY apps/web ./apps/web
COPY packages/contracts ./packages/contracts
COPY packages/database ./packages/database
COPY packages/typescript-config ./packages/typescript-config

RUN pnpm --filter @hireline/database build \
  && pnpm --filter @hireline/contracts build \
  && pnpm --filter @hireline/web build

# --- runtime ---------------------------------------------------------------
# The Vite build bundles the TanStack Start server and the client into
# apps/web/dist, so the runtime image needs no node_modules at all:
# server.mjs serves dist/client as static assets and forwards everything
# else to the bundled server fetch handler.
FROM node:24.21.0-alpine AS runtime
ENV NODE_ENV=production
RUN addgroup -S hireline && adduser -S hireline -G hireline
WORKDIR /app/apps/web

COPY --from=builder /app/apps/web/package.json ./package.json
COPY --from=builder /app/apps/web/server.mjs ./server.mjs
COPY --from=builder /app/apps/web/dist ./dist

USER hireline
EXPOSE 3001
CMD ["node", "server.mjs"]
