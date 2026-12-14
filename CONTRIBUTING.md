# Contributing to Hireline

Thanks for contributing. This repository is a private pnpm + Turbo monorepo;
the working agreement below keeps changes reviewable and the stack runnable
for the next contributor.

## Before you start

- Issues and specs live in **Linear**, project **Hireline**:
  https://linear.app/benrasha/project/hireline-112524777104/overview
  (see `docs/agents/issue-tracker.md`). Do not file GitHub issues for
  planned work; ask for a Linear issue instead.
- Only issues labelled `ready-for-agent` (see `docs/agents/triage-labels.md`)
  are fully specified for an AFK agent; anything else needs human
  clarification first.
- Follow the domain vocabulary in `docs/agents/domain.md`; flag conflicts
  with an ADR (`docs/adr/`) explicitly instead of silently overriding them.

## Development setup

Follow the root [`README.md`](./README.md): install the pinned Node/pnpm,
copy `.env.example` to `.env`, start `docker compose up -d db`, run
`pnpm --filter @hireline/database db:migrate`, then `pnpm dev`.

## Branching

- Work in your own git worktree/branch off `origin/master`; never commit
  directly to `master`.
- Use the branch name suggested by Linear for the issue, or
  `<type>/<issue-id>-<kebab-title>` (e.g. `feat/ben-42-add-login`).
- One issue per branch/PR. Keep the change as small and complete as the
  issue allows; no unrelated refactors or formatting churn.

## Commits

Conventional Commits, enforced by commitlint (`.commitlintrc.json`):

- type: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`,
  `ci`, `chore` or `revert`; optional scope such as `server`, `web`,
  `contracts`, `database`.
- lowercase subject (never start-case, pascal-case or upper-case), header at
  most 72 characters, body lines at most 100.
- body: what changed and why, plus `Refs: BEN-86`-style Linear references
  and the Linear issue URL where known.
- Husky/lint-staged hooks (oxlint --fix, oxfmt) may adjust files on commit;
  include those adjustments.

Example:

```text
feat(server): add refresh-token rotation

Rotate refresh tokens on use and revoke the presented token.

Refs: BEN-42
```

## Code and checks

- TypeScript, oxlint and oxfmt are the house tools; shared config lives in
  `packages/oxlint-config` and `packages/typescript-config`. Editor
  recommendations are checked in at `.vscode/extensions.json`.
- Run the checks relevant to what you touched and say honestly what you ran
  (and what you could not run, e.g. missing local env values):

  ```bash
  pnpm build        # or pnpm --filter @hireline/server build, …/web build, etc.
  pnpm lint
  pnpm typecheck
  pnpm test         # server Vitest unit tests; test:e2e needs a database env
  pnpm format       # oxfmt --check
  ```

- `apps/web` has no test/lint harness of its own beyond `oxlint .` via the
  root `lint` task; do not invent one in a feature PR.
- Add or update tests next to the existing tests for changed behaviour
  (server: Vitest under `apps/server`).

## Database changes

- Schema lives in `packages/database`. After changing it, run
  `pnpm --filter @hireline/database db:generate` and include the generated
  migration in the PR.
- Never run `db:push` (or `db:migrate`) against a real/production database
  from a feature branch without saying so in the PR description.
- Call out migration notes (backfills, downtime, rollback) in the PR using
  the PR template checklist.

## Pull requests

- Open PRs against `master` using `.github/pull_request_template.md`; link
  the Linear issue (`Refs: BEN-…` in the body is enough) and complete its
  checklist (tests, docs, migration notes).
- Do not merge your own PR without review, and do not push to a branch you
  did not create unless the issue says to.
- Never commit `.env` files, secrets, or `dist/` output.

## Reporting security issues

Follow [`SECURITY.md`](./SECURITY.md) — do not open a public issue for a
vulnerability.
