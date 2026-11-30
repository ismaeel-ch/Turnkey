# How Turnkey was built on GitHub

Turnkey was built by one person directing a team of AI coding agents working in parallel. Every change went through
the same GitHub flow a software house would use: an issue, a branch, a pull request, checks, a squash merge, and a
release that deploys. Nothing reached `main` or the live site any other way.

Counts below are from 30 Nov 2026, just before submission.

| What                  | Count | Where to see it                                                                           |
| --------------------- | ----- | ----------------------------------------------------------------------------------------- |
| Issues opened         | 110   | [Issues](https://github.com/ismaeel-ch/Turnkey/issues?q=is%3Aissue)                       |
| Pull requests merged  | 199   | [Merged pull requests](https://github.com/ismaeel-ch/Turnkey/pulls?q=is%3Apr+is%3Amerged) |
| Releases (each a tag) | 31    | [Releases](https://github.com/ismaeel-ch/Turnkey/releases), latest v0.5.17                |
| GitHub Actions runs   | 800+  | [Actions](https://github.com/ismaeel-ch/Turnkey/actions)                                  |
| Unit test files       | 113   | [`tests/unit`](../../tests/unit)                                                          |
| Browser checks        | 286   | [`tests/e2e/flows.cjs`](../../tests/e2e/flows.cjs), run as 15 parallel flows in CI        |

## The flow of one change

1. **Issue.** Each piece of work starts as an issue that says what is wrong or wanted and how we will know it is done.
   Templates are in [`.github/ISSUE_TEMPLATE`](../../.github/ISSUE_TEMPLATE).
2. **Branch.** One branch per issue. Nobody pushes to `main`; that rule is in [`CLAUDE.md`](../../CLAUDE.md) and
   [`docs/RUNBOOK.md`](../RUNBOOK.md), which every agent reads first.
3. **Pull request.** One purpose per pull request, small enough to review, naming its issue and saying what was
   verified and how. The layout comes from
   [`.github/pull_request_template.md`](../../.github/pull_request_template.md), and
   [`CODEOWNERS`](../../.github/CODEOWNERS) maps folders to owners.
4. **Checks (CI).** [`ci.yml`](../../.github/workflows/ci.yml) runs when a pull request is labelled `ready-to-merge`:
   a secrets scan, lint, strict type check, unit tests, a production build and a bundle size check, then the browser flows in parallel
   against that build. Running only on pull requests about to merge keeps the shared CI budget for changes that
   are ready.
5. **Squash merge.** A pull request merges only when every check is green, as one commit on `main` that names the
   pull request. `main` has a linear history you can read top to bottom.
6. **Release (CD).** A release is a pull request that raises `version` in `package.json` and adds a section to
   [`CHANGELOG.md`](../../CHANGELOG.md). When it merges,
   [`release.yml`](../../.github/workflows/release.yml) runs the checks again, deploys to Vercel, confirms
   `/api/health` reports the new version and commit, then creates the tag and the GitHub release. The live site is
   only ever changed by a release.
7. **Live checks.** After a deploy, [`live-check.yml`](../../.github/workflows/live-check.yml) runs a smoke test on
   the public site (health, headers, a sample build, share links, one real Live build), and
   [`judge-walk.yml`](../../.github/workflows/judge-walk.yml) walks the judges' route through the live app with a screenshot after each step.
   [`visual-baselines.yml`](../../.github/workflows/visual-baselines.yml) refreshes the screenshot baselines the
   `visual` flow compares against.

## Rules kept throughout

- **No secrets in the repo.** `npm run check:secrets` runs in every CI and release run. Keys live only in Vercel's
  environment variables. See [`SECURITY.md`](../../SECURITY.md).
- **Small, owned changes.** [`docs/PLAN.md`](../PLAN.md) lists which agent owns which folders, so parallel work does
  not collide.
- **Decisions written down.** Design decisions are recorded in [`docs/adr/`](../adr/README.md).
- **Every release explained.** [`CHANGELOG.md`](../../CHANGELOG.md) has a section per version saying what changed
  for the person using the app.
- **Clean at submission.** Every issue and pull request was merged or closed with a note before the final release;
  anything left for later carries the `future` label.
