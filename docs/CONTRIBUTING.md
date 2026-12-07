# How we work

## Agile flow
1. Work is tracked as GitHub **Issues** (user stories, see `.github/ISSUE_TEMPLATE/`) on a **Project board**: Backlog -> Sprint -> In progress -> In review -> Done.
2. Sprints are 1 week. Plan from [BACKLOG.md](BACKLOG.md); review the board at the end of the sprint and write down what slipped.
3. Branch from `main`: `feature/<issue>-short-name`, `fix/...`, `chore/...`.

## Code review
- Every change goes through a **pull request** using the PR template. No direct pushes to `main` (branch protection).
- Required before merge: CI green (tests, image builds, Prometheus rule tests) + one approving review from a code owner.
- Reviewers check: tests, error handling, logging/metrics for new failure modes, no secrets, runbook/alert impact, rollback plan.
- Small PRs (< 300 lines) with a description of *why*. Squash-merge with a clear message.

## Branch protection settings (Settings -> Branches -> main)
- Require a pull request before merging, require approvals (1), require review from Code Owners
- Require status checks: `Node API - test`, `React UI - test and build`, `Spring Boot - verify`, `Prometheus rules - lint and unit test`
- Require branches to be up to date; block force pushes

## Definition of done
Code + tests + metrics/logs + docs/runbook updated + deployed through the pipeline + verified in the dashboard.
