# syntax=docker/dockerfile:1
# Production image for @hireline/server (deploy target: Railway).
#
# Build from the repository root (the monorepo context is required so the
# workspace packages @hireline/contracts and @hireline/database resolve):
#
#   docker build -f apps/server/Dockerfile -t hireline-server .
#
# Toolchain is pinned to the versions in the root package.json
# (Node 24.21.0 / pnpm 12.29.0).

FROM node:24.21.0-alpine AS base
RUN corepack enable && corepack prepare pnpm@12.29.0 --activate
WORKDIR /app

# --- builder ---------------------------------------------------------------
FROM base AS builder
# Native build tooling for install scripts; discarded with this stage.
RUN apk add --no-cache python3 make g++

# Copy every workspace manifest first so `pnpm install` stays off the
# layer cache.
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml turbo.json ./
COPY apps/server/package.json ./apps/server/package.json
COPY packages/contracts/package.json ./packages/contracts/package.json
COPY packages/database/package.json ./packages/database/package.json
COPY packages/generators/package.json ./packages/generators/package.json
COPY packages/oxlint-config/package.json ./packages/oxlint-config/package.json
COPY packages/typescript-config/package.json ./packages/typescript-config/package.json

RUN pnpm install --frozen-lockfile

# Copy the sources the server build needs (config packages included because
# the tsconfig files extend them). Turbo builds the workspace dependencies
# (@hireline/contracts, @hireline/database) in graph order via the `^build`
# dependsOn in turbo.json, then the server itself — the trailing `...` means
# "this package plus its dependencies". Turbo's graph includes
# devDependencies, so @hireline/generators (dev-only, hence its source copy
# above) is built too and then pruned away with the other devDependencies;
# it never reaches the runtime stage.
COPY apps/server ./apps/server
COPY packages/generators ./packages/generators
COPY packages/contracts ./packages/contracts
COPY packages/database ./packages/database
COPY packages/typescript-config ./packages/typescript-config

RUN --mount=type=cache,target=/app/.turbo/cache \
  pnpm exec turbo run build --filter=@hireline/server... \
  && pnpm prune --prod

# --- runtime ---------------------------------------------------------------
FROM node:24.21.0-alpine AS runtime
ENV NODE_ENV=production
RUN addgroup -S hireline && adduser -S hireline -G hireline
WORKDIR /app

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/pnpm-workspace.yaml ./pnpm-workspace.yaml
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/server/node_modules ./apps/server/node_modules
COPY --from=builder /app/apps/server/package.json ./apps/server/package.json
COPY --from=builder /app/apps/server/dist ./apps/server/dist
COPY --from=builder /app/packages/contracts/package.json ./packages/contracts/package.json
COPY --from=builder /app/packages/contracts/dist ./packages/contracts/dist
COPY --from=builder /app/packages/contracts/node_modules ./packages/contracts/node_modules
COPY --from=builder /app/packages/database/package.json ./packages/database/package.json
COPY --from=builder /app/packages/database/dist ./packages/database/dist
COPY --from=builder /app/packages/database/node_modules ./packages/database/node_modules

USER hireline
EXPOSE 3000
CMD ["node", "apps/server/dist/main.js"]
