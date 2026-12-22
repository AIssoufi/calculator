# Checks

Locally, check what a change touches, and leave the whole suites to the CI, which runs every check on each pull request (its jobs are listed at the end of this section):

```bash
pnpm exec eslint <changed files>                           # ESLint on the changed files
pnpm exec prettier --check <changed files>                 # Prettier on the changed files
pnpm typecheck                                             # TypeScript, after a change of TypeScript
pnpm vitest related --run <changed files>                  # the unit tests of the change
node --test <spec files>                                   # the tests of a changed script of scripts/
pnpm exec playwright test <spec files> --project=chromium  # the end-to-end specs the change touches
pnpm build                                                 # the build, when the change can break it
```

- Outside the CI, Vitest runs 2 workers at most (`maxWorkers` in [`vite.config.js`](../../vite.config.js)) and Playwright 1 (`workers` in [`playwright.config.js`](../../playwright.config.js)), so that a run leaves room for the rest of the machine; the CI keeps their defaults. Both read any non-empty `CI` as the CI.
- Vitest relates `vite.config.js`, `package.json`, [`src/setupTests.ts`](../../src/setupTests.ts) and what it imports to every test of the app: naming one of them runs the whole suite, so leave them out of the list, and that run to the CI.
- A local run of a spec starts the preview server alone. The spec of the dev server and its server run on the CI, or locally with `E2E_DEV_SERVER=1`.
- Run a whole suite locally only when the CI cannot show a failure. Wait for the CI of a pull request with `gh pr checks <pr> --watch --fail-fast`, in the background rather than in a loop.

The sessions of the [AI workflow](../ai-workflow/overview.md) share one small server, so they follow this rule strictly: see [Targeted locally, in full in the CI](../ai-workflow/checks.md#targeted-locally-in-full-in-the-ci). The scripts of `package.json` run each check on the whole repository, as the CI does:

```bash
pnpm lint          # ESLint, as in the CI
pnpm format        # Prettier: formats every file
pnpm format:check  # Prettier: fails on a file that is not formatted, as in the CI
pnpm typecheck     # TypeScript, as in the CI
pnpm test          # a single run of the unit tests, as in the CI
pnpm test:watch    # watch mode: re-runs the tests of the changed files
pnpm test:e2e      # the end-to-end tests of the production build in Chromium, as in the CI
```

[ESLint](https://eslint.org/) applies its recommended rules, the [typescript-eslint](https://typescript-eslint.io/) rules to `src/` and `e2e/`, and to `src/` the React rules of [`@eslint-react/eslint-plugin`](https://eslint-react.xyz/) and the Rules of Hooks of [`eslint-plugin-react-hooks`](https://react.dev/reference/eslint-plugin-react-hooks); its settings are in [`eslint.config.js`](../../eslint.config.js).

[Prettier](https://prettier.io/) owns the layout of the code and the docs: two-space indents, single quotes in the scripts and double quotes in JSX, semicolons and lines of 100 characters, set in [`prettier.config.mjs`](../../prettier.config.mjs). `eslint-config-prettier` turns off the ESLint rules that would disagree with it. The `pre-commit` hook formats the staged files with Prettier and leaves their unstaged changes out of the commit; `pnpm format` formats every file at once, and your editor can format on save with the Prettier extension. The commit that formatted the whole repository is listed in [`.git-blame-ignore-revs`](../../.git-blame-ignore-revs): `git config blame.ignoreRevsFile .git-blame-ignore-revs` makes `git blame` skip it, as GitHub does.

The app is written in [TypeScript](https://www.typescriptlang.org/), in strict mode. Vite and Vitest strip the types without checking them, so `pnpm typecheck` runs `tsc` on `src/`, with the settings of [`tsconfig.json`](../../tsconfig.json), then on `e2e/`, with those of [`e2e/tsconfig.json`](../../e2e/tsconfig.json), then on the Worker, `worker/`, with the types of the Workers runtime of [`worker/tsconfig.json`](../../worker/tsconfig.json), then on the specs of the Worker, which Vitest runs in Node.js, with the types of Node.js too, of [`worker/tsconfig.spec.json`](../../worker/tsconfig.spec.json), and fails on any type error. The configuration files and the scripts of `scripts/` stay in JavaScript.

`tsc` is TypeScript 7.0, the native compiler, installed under the alias `typescript7`. TypeScript 7.0 has no JavaScript API, and typescript-eslint accepts TypeScript below 6.1 only, so the package `typescript` is `@typescript/typescript6`, the API of TypeScript 6.0, which typescript-eslint, @eslint-react, commitlint, the scripts of `scripts/design-system/` and `worker/wranglerConfig.spec.ts` import ([decision 0029](../decisions/0029-check-the-types-with-typescript-7.md)). `pnpm exec tsc6 --noEmit --project <project>` checks a project with TypeScript 6.0, to compare.
