# 0028. Check locally what a change touches, and everything in parallel CI jobs

- Date: 2026-12-16
- Status: Accepted

## Context

The Claude Code sessions of the [AI workflow](../ai-workflow/overview.md) run on one small server of the owner, 4 threads and 15 GB for the whole fleet of every repository. An audit of 2026-12-16 counted 6.6 hours of heavy commands in a week, full test suites, type checks, builds and browser tests, most of them a second run of what the CI runs on every push, and 0.7 hours with three to five of them at once, each slowing the others down. Vitest and Playwright sized their workers on the cores of the machine, blind to the other sessions, and `pnpm test:e2e` started the dev server of Vite beside the preview server, for a spec of 2 tests, even when a session ran one spec.

On GitHub, the CI ran every check in one job, one step after the other: 8 min 21 s on `8fbfe8a` (run 49677877513), with 16 s of setup and install, 26 s of lint, formatting and types, 1 min 44 s of unit tests, 2 s of build and 5 min 44 s of end-to-end tests. The repository is public, so its runners cost nothing.

## Decision

The super master decided it for the owner on 2026-12-16, for every repository (#393):

- **Locally, what a change touches**: the lint and the formatting of the changed files, the type check, the unit tests related to the change (`pnpm vitest related --run <files>`), the end-to-end specs it adds or touches, in Chromium, and the build only when the change can break it. Outside the CI, `vite.config.js` gives Vitest 2 workers at most, and `playwright.config.js` gives Playwright 1. The project `dev-server` and its server run on the CI only, or locally with `E2E_DEV_SERVER=1`, so that a local spec starts the preview server alone.
- **In the CI, everything, as parallel jobs**, each from its own install: the audit, lint, formatting, types, build and script budget in one job; the unit tests in another; and the end-to-end tests in three shards, `pnpm test:e2e --shard=<i>/3`, each restoring the cached Chromium. The CI keeps the default workers of Vitest and Playwright.
- **Every end-to-end test may run beside the others of its file** (`fullyParallel`). Playwright fills each shard with about the same number of tests, from a list in the order of the files; without it, a whole file goes to one shard and one worker, and the accessibility spec alone, 109 tests, took 175 s.

The rule is written in [Development](../development/checks.md) and [Checks](../ai-workflow/checks.md#targeted-locally-in-full-in-the-ci), and in the README. The repository has no `CLAUDE.md`, and gets none: the sessions receive the rule from the `verify-and-merge` skill, and a `CLAUDE.md` would be loaded by every session (decision of the owner on #393).

## Alternatives considered

- **Two shards**: from the durations of run 49677877513, the busier one would have held about 2.9 minutes of tests on its 2 workers, against 2.3 for the busiest of three.
- **Shards of whole files**: the shard of the accessibility spec would have run its 175 s on one worker, about 40 s more than the same shard split by test.
- **One build shared by the shards**, uploaded as an artifact: the build takes 2 s, less than an upload and a download.
- **A reusable setup for the jobs** (a composite action): it would save four copies of the same three steps, but hide them from a reader of the workflow, and Dependabot updates the pinned actions of a workflow file directly.

## Consequences

- The CI of the first push of #394 took 2 min 48 s (run 49789838964), against 8 min 21 s before. Its longest job, the first shard of the end-to-end tests, took 2 min 45 s, 2 min 20 s of them for its tests; the second and third shards took 1 min 39 s and 2 min 8 s, the unit tests 2 min 20 s and the static checks with the build 59 s. The shards ran 222 tests each, and the same 665 end-to-end tests passed, with the same one skipped by its spec; the 4,745 tests of Vitest ran as before, and the tests of the scripts with the 11 of `scripts/test-runners/`.
- Each job repeats the checkout, the setup of pnpm and Node.js and the install, about 16 s each, so the run takes more runner minutes than before, at no cost on a public repository.
- The job "Install, lint, test and build", which decisions [0011](0011-move-to-typescript.md), [0012](0012-add-playwright-smoke-tests.md) and [0013](0013-add-prettier.md) name, no longer exists. No branch protection required it.
- A failed end-to-end test uploads its traces as the artifact of its shard, `e2e-test-results-shard-<i>-attempt-<n>`.
- Locally, a session waits for one of the 2 slots that `heavy.sh` of the `verify-and-merge` skill shares across the server before a build or a run of Playwright, and a whole suite runs there only when the CI cannot show a failure.
