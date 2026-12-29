# Hireline

Hireline is a pnpm + Turbo monorepo containing a NestJS API server and a
TanStack Start web app, with shared Zod contracts and a Drizzle/PostgreSQL
database package.

| Path                         | Package                       | Description                                     |
| ---------------------------- | ----------------------------- | ----------------------------------------------- |
| `apps/web`                   | `@hireline/web`               | Web app (TanStack Start / React, Vite)          |
| `apps/server`                | `@hireline/server`            | API server (NestJS)                             |
| `packages/contracts`         | `@hireline/contracts`         | Shared Zod schemas (build: `tsc`)               |
| `packages/database`          | `@hireline/database`          | Drizzle schema and migrations (build: `tsdown`) |
| `packages/generators`        | `@hireline/generators`        | Test data generators                            |
| `packages/oxlint-config`     | `@hireline/oxlint-config`     | Shared oxlint config                            |
| `packages/typescript-config` | `@hireline/typescript-config` | Shared TypeScript config                        |

Issues and specs live in Linear (project **Hireline**), not in GitHub Issues
— see `docs/agents/issue-tracker.md`. To contribute, read
[`CONTRIBUTING.md`](./CONTRIBUTING.md); to report a security issue, read
[`SECURITY.md`](./SECURITY.md).

## Prerequisites

- **Node.js 24.21.0** — pinned in `.node-version` / `.nvmrc` and in the root
  `engines` field. With nvm: `nvm install` then `nvm use`.
- **pnpm 12.31.0** — pinned via `packageManager` in the root `package.json`.
  Enable Corepack (`corepack enable`) so the pinned version is used.
- **Docker** (with Docker Compose) — only needed for the local database and
  observability stack. If you already have a PostgreSQL database, you can
  skip this and point `.env` at it instead.

## Clone and install

```bash
git clone https://github.com/ivvan-grishchenko/hireline.git
cd hireline
pnpm install --frozen-lockfile
```

## Configure the environment

Copy the example env file and fill in the values:

```bash
cp .env.example .env
```

On Windows PowerShell: `Copy-Item .env.example .env`.

`.env` is gitignored — never commit it. The variables in `.env.example` are:

| Variable                                                  | Meaning                                                                                               |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                                                | `development` locally                                                                                 |
| `APP_PORT`                                                | Server port (3000)                                                                                    |
| `APP_URL`                                                 | Server base URL (`http://localhost:3000`)                                                             |
| `WEB_URL`                                                 | Web base URL (`http://localhost:3001`)                                                                |
| `OTEL_SERVICE_NAME`, `OTEL_EXPORTER_OTLP_ENDPOINT`        | OpenTelemetry service name / collector endpoint (`http://localhost:4318` locally)                     |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | PostgreSQL connection parts (used by the server and by `docker-compose.yaml`)                         |
| `DATABASE_URL`                                            | Full PostgreSQL URL for Drizzle, e.g. `postgresql://<DB_USER>:<DB_PASSWORD>@localhost:5432/<DB_NAME>` |
| `MAIL_API_KEY`, `MAIL_FROM`                               | Mail provider key and sender                                                                          |
| `JWT_SECRET`, `JWT_TTL`                                   | JWT signing secret and ttl (`15m` in the example)                                                     |
| `TOTP_ENCRYPTION_KEY`                                     | Key used to encrypt TOTP secrets                                                                      |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`                | Google OAuth credentials                                                                              |
| `VITE_API_URL`                                            | API base URL seen by the web app (`http://localhost:3000`)                                            |

For a local Docker database, `DB_HOST`/`DB_PORT` are `localhost`/`5432` and
you must choose `DB_USER`, `DB_PASSWORD` and `DB_NAME` yourself; the
`docker-compose.yaml` `db` service uses those same values.

## Start the dependencies

```bash
docker compose up -d db
```

This starts only PostgreSQL. To also start the observability stack
(OpenTelemetry collector, Grafana, Tempo, Loki, Mimir):

```bash
docker compose up -d
```

## Prepare the database

Apply the checked-in migrations with Drizzle Kit (uses `DATABASE_URL` from
the root `.env`):

```bash
pnpm --filter @hireline/database db:migrate
```

If you changed the database schema in `packages/database`, generate a new
migration and inspect it before committing:

```bash
pnpm --filter @hireline/database db:generate
```

Do not run `db:push` against a real database.

## Run the app

From the repo root, Turbo builds the shared packages and starts every app
in watch mode:

```bash
pnpm dev
```

| Service                                      | URL / port                                    |
| -------------------------------------------- | --------------------------------------------- |
| Web app (`@hireline/web`, Vite dev server)   | http://localhost:3001                         |
| API server (`@hireline/server`, NestJS)      | http://localhost:3000 (`APP_PORT`)            |
| API reference (Scalar, served by the server) | http://localhost:3000/docs                    |
| PostgreSQL (`db`)                            | localhost:5432                                |
| OpenTelemetry collector                      | 4317 (gRPC), 4318 (HTTP/OTLP), 55679 (zpages) |
| Grafana                                      | http://localhost:3002                         |
| Tempo                                        | http://localhost:3200                         |
| Loki                                         | http://localhost:3100                         |
| Mimir                                        | http://localhost:9009                         |

To run one side only:

```bash
pnpm --filter @hireline/server dev   # NestJS API on APP_PORT (3000)
pnpm --filter @hireline/web dev       # web app on 3001
```

## Production Docker images

Each app has a pinned production image (Node 24.21.0 / pnpm 12.31.0, the
versions in the root `package.json`) for the Railway deploy target. Build
from the repository root — the monorepo context is required:

```bash
docker build -f apps/server/Dockerfile -t hireline-server .
# VITE_API_URL is inlined into the web bundle at build time (Vite import.meta.env),
# so it must be passed as a build arg, not a runtime env var:
docker build -f apps/web/Dockerfile -t hireline-web \
  --build-arg VITE_API_URL=https://api.example.com .
```

The root `.dockerignore` keeps `node_modules`, local build outputs and
`.env` secrets out of the build context; runtime configuration is supplied
as environment variables (see `.env.example`).

Smoke-check a built image locally:

```bash
# server: API reference responds at /docs (APP_PORT is the container port)
docker run --rm -p 3000:3000 \
  -e APP_PORT=3000 -e DATABASE_URL=postgresql://user:pass@host:5432/db \
  -e DB_HOST=host -e DB_USER=user -e DB_PASSWORD=pass -e DB_NAME=db \
  -e JWT_SECRET=... -e JWT_TTL=15m -e TOTP_ENCRYPTION_KEY=... \
  -e MAIL_API_KEY=... -e MAIL_FROM=... \
  -e GOOGLE_CLIENT_ID=... -e GOOGLE_CLIENT_SECRET=... \
  -e REDIS_URL=redis://host:6379 \
  hireline-server
curl http://localhost:3000/docs

# web: serves the TanStack Start page on $PORT (default 3001)
docker run --rm -p 3001:3001 hireline-web
curl http://localhost:3001/
```

On Railway, point each service at its Dockerfile with the repository root as
the build context, and set `VITE_API_URL` as a _build_ variable on the web
service (Railway build variables are available to the Dockerfile build; a
runtime variable is too late — the value is baked into the bundle). Set
`APP_PORT` on the server service to the value of Railway's injected `PORT`
(the web service listens on `PORT` directly, default 3001).

The images do not run database migrations: against a fresh database, apply
them from a full checkout (`pnpm --filter @hireline/database db:migrate`)
as part of the deploy, before pointing traffic at the new server release.

## Build, lint, typecheck, test, format

Root scripts delegate to Turbo, which runs each package's script where it
exists (`apps/web` has no test script; the server runs Vitest unit and e2e
tests):

```bash
pnpm build        # turbo run build (contracts via tsc, database via tsdown, apps)
pnpm lint         # turbo run lint (oxlint per package)
pnpm typecheck    # turbo run typecheck
pnpm test         # turbo run test (server Vitest)
pnpm format       # oxfmt --check, from the repo root
pnpm format:fix   # oxfmt .
```

Per-package equivalents use `pnpm --filter <package> <script>`, e.g.
`pnpm --filter @hireline/server test`, `pnpm --filter @hireline/web build`,
`pnpm --filter @hireline/contracts build`,
`pnpm --filter @hireline/database build`.

Commits are checked by Husky/lint-staged (oxlint --fix, oxfmt) and commitlint
(see `.commitlintrc.json`); see `CONTRIBUTING.md` for the conventions.

## Licence status

This is a private monorepo: the root, server and web manifests all declare
`"private": true` with `"license": "UNLICENSED"` — there is no open-source
licence grant. See `CONTRIBUTING.md` for the working agreement.
