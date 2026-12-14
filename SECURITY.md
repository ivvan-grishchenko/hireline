# Security Policy

Hireline is a private repository with no public release channel yet, so
there are no supported-version guarantees beyond the current `master`
branch. Fixes land on `master` first; deployment is out of scope for this
document.

## Reporting a vulnerability

Please do **not** open a public GitHub issue, pull request, or Linear issue
with exploit details.

Instead, report privately to the repository maintainer
(Grishchenko Ivan, the `author` in the root `package.json`) through a
private channel — e.g. a GitHub private vulnerability report
(Repository → Security → Advisories) if enabled, or direct contact with the
maintainer outside the public tracker.

Include, as far as you can:

- a description of the issue and its impact;
- steps to reproduce (or a proof of concept) against a local checkout;
- the affected area (e.g. `apps/server`, `apps/web`, `packages/database`);
- any suggested fix.

## What to expect

- Acknowledgement of a credible report as soon as practical.
- No public disclosure of details until a fix is available or the reporter
  agrees otherwise.
- Credit in the fixing commit/PR description unless you prefer anonymity.

## Out of scope / please avoid

- Do not test against any deployed instance you do not own.
- Do not include real secrets, tokens, or personal data in a report; use
  placeholder values from `.env.example`.
- Reports about dependencies are welcome when the finding is reachable in
  this codebase (e.g. through `apps/server` or `packages/database`); pure
  "update package X" notes belong in a regular Linear issue.
