## What changed

<!-- One or two sentences. What changed and why. -->

## Linear issue

<!-- Refs: BEN-…  (link the issue in the Hireline Linear project) -->

## Checklist

- [ ] Tests: new/changed behaviour is covered by tests next to the existing
      tests, and the relevant test command was run (name it below). Or:
      no test changes needed because … (say why).
- [ ] Docs: README/CONTRIBUTING/docs updated where behaviour, commands,
      ports or env vars changed — or no docs changes needed because …
- [ ] Migrations: no database schema change, **or**
      `pnpm --filter @hireline/database db:generate` was run and the
      generated migration is included. Migration notes (backfill, downtime,
      rollback): …
- [ ] `pnpm lint`, `pnpm typecheck` and `pnpm format` pass (or failures are
      pre-existing and unrelated — list them).
- [ ] No `.env` files, secrets or `dist/` output committed.
- [ ] Conventional Commit messages (`feat(server): …`, header ≤ 72 chars)
      with a `Refs: BEN-…` body line.

## Checks run

<!-- Paste the exact commands and their results, e.g.
     `pnpm --filter @hireline/server test` — passed.
     Honestly note anything you could not run (missing env, ports, …). -->

## Notes for reviewers

<!-- Anything a reviewer must know: scope limits, follow-ups, ADR conflicts. -->
