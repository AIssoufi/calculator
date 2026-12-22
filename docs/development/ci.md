# CI

The [CI workflow](../../.github/workflows/ci.yml) runs on every pull request and every push to `master`, as parallel jobs ([decision 0028](../decisions/0028-check-locally-what-a-change-touches-and-everything-in-parallel-ci-jobs.md)). Each one installs the dependencies with `pnpm install --frozen-lockfile`, which fails when `pnpm-lock.yaml` does not match `package.json`, then:

1. « Audit, lint, check the types and build » audits the dependencies with `pnpm audit --audit-level=moderate`, lints the code, checks the formatting and the types, builds the app and checks the script budget of the first page (`pnpm check:budget`);
2. « Run the unit tests » runs the tests once, `pnpm test`;
3. « Run the end-to-end tests in Chromium (1/3) », `(2/3)` and `(3/3)` each run a third of the end-to-end tests, `pnpm test:e2e --shard=<i>/3`: the smoke, visual, security header and accessibility tests and the spec of the dev server. Each shard builds and serves the app itself, caches Chromium between runs until Playwright changes, and uploads the trace and the screenshot of each failed test; a failed shard lets the others finish.

A moderate or higher advisory against the lockfile, a lint error, a file that Prettier would format, a type error, a failed build, a script budget exceeded, a failing unit test or a failing smoke, visual, security header or accessibility test in Chromium fails its job. On a pull request, one more job checks the commit messages and the title (see [Commit messages](commit-messages.md)). The run lasts as long as its longest job.

The [Audit workflow](../../.github/workflows/audit.yml) runs the same `pnpm audit --audit-level=moderate` on `master` every Monday, and on demand from the Actions tab, so an advisory published against an unchanged lockfile fails a run. Like the [Live check](../deployment/live-check.md), GitHub turns it off after 60 days without activity: turn it back on with `gh workflow enable audit.yml`. Run the same command locally: it reads the lockfile and needs no install.

## What each check guards

| Check                                    | What it guards                                                                                           |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| TypeScript strict, ESLint, Prettier      | Types and conventions, on the app and on the end-to-end tests                                            |
| Unit tests (Vitest, Node.js test runner) | The engine, the formats, the store, the components                                                       |
| End-to-end tests (Playwright)            | Each screen against its mockup capture, the share links, the keyboard, the layouts from 320px to desktop |
| Accessibility (axe)                      | Every screen, every state, on every pull request                                                         |
| Design tokens check                      | No hand-written value outside the design system                                                          |
| Live check                               | The production site, its headers and its Content-Security-Policy, a few times a day                      |
| Dependabot check                         | The weekly updates of Dependabot: a failed run opens an issue, checked every day                         |
