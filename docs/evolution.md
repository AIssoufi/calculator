# Evolution

How the project's stack changed, era by era, oldest first. Each tool change has its Architecture Decision Record in [`decisions/`](decisions/).

The figures of the npm eras were measured on 2026-10-20 from the last commit of each era, rebuilt in a detached worktree with the method of the [baseline of the npm eras](#baseline-of-the-npm-eras); the Vite and TypeScript eras use the method of the [baseline of the TypeScript era](#baseline-of-the-typescript-era-5), and the later eras were measured by a measuring tool kept outside the repository, as each of their sections tells. That tool times and runs the commands of the [baseline of the TypeScript era](#baseline-of-the-typescript-era-5), with the differences named below, so each figure can be measured again by hand: it checks out the Before and the After commits in detached worktrees on the same machine and measures them in alternation, three runs of each figure, and gives the median first, then the three runs. It times `pnpm install --frozen-lockfile` after deleting `node_modules`, `pnpm build` after deleting `build/` but keeping `node_modules/.vite`, the start of `vite` until it serves the page, and `pnpm test`; it reads the raw sizes of the script and the stylesheet of `build/assets/` with `wc -c` and their gzipped sizes with the level 6 of the zlib of Node.js, the number of tests from the summaries of the Node.js test runner, Vitest and Playwright, the direct dependencies from the keys of `package.json`, the advisories from `pnpm audit --json`, and the four scores of Lighthouse on `build/` served locally with its default mobile settings. The CI durations come from the run of each pull request, or of the push of the Before commit to `master`, from `createdAt` to `updatedAt` in `gh run view`, and the job times from the jobs of that run. The eras of Dependabot, the security headers, the Live check, the pre-commit hook and axe were written afterwards (#91): their figures were measured on 2026-11-01 with Node.js 26.13.0 and pnpm 12.14.0 in detached worktrees, sizes with `gzip -c`, and only the install and end-to-end times in alternation, so a figure of these eras compares with its own table, not with the eras around it. The [current state](#current-state) gives today's figures. Each table compares the last commit of the previous era (Before) with the last commit of the era (After). `npm audit` and `pnpm audit` read today's advisory database, so they count what is known to be vulnerable today, not what was known at the time.

## 2018: a Create React App with Redux, on GitHub Pages

The calculator was generated with Create React App, split into components, then wired to a Redux store. A manual `npm run deploy` published the build to GitHub Pages with the `gh-pages` package. The project had no test and no CI.

Last commit: `ba770d8` (2018-04-27).

| Figure                                                             | Before     | After                                      |
| ------------------------------------------------------------------ | ---------- | ------------------------------------------ |
| Stack                                                              | no project | `react-scripts` 1.1.4, React 16.3, Redux 4 |
| Install time (`npm ci`)                                            | no project | 4.19 s                                     |
| Build time (`npm run build`)                                       | no project | 2.32 s                                     |
| JavaScript, raw / gzipped                                          | no project | 162,560 B / 50,222 B                       |
| CSS, raw / gzipped                                                 | no project | 2,689 B / 1,024 B                          |
| Direct dependencies                                                | no project | 6                                          |
| `npm audit` vulnerable packages (low / moderate / high / critical) | no project | 15 / 74 / 109 / 106 (304)                  |
| Tests                                                              | no project | 0                                          |
| Lighthouse                                                         | no project | not measured                               |

Decisions:

- [0001. Bootstrap the app with Create React App](decisions/0001-bootstrap-with-create-react-app.md)
- [0002. Manage the calculator state with Redux](decisions/0002-manage-state-with-redux.md)
- [0003. Deploy the demo to GitHub Pages with gh-pages](decisions/0003-deploy-to-github-pages-with-gh-pages.md)

## 2023: English names, React 18 and Redux Toolkit

The dependencies from 2018 were five years old. The components and variables were renamed in English, React, React Redux and `react-scripts` were upgraded, and the Redux code moved to Redux Toolkit slices. `yarn.lock` was removed, leaving npm and `package-lock.json` alone.

Last commit: `59102ea` (2023-08-06).

| Figure                                                             | Before                                     | After                                                |
| ------------------------------------------------------------------ | ------------------------------------------ | ---------------------------------------------------- |
| Stack                                                              | `react-scripts` 1.1.4, React 16.3, Redux 4 | `react-scripts` 5.0.1, React 18.2, Redux Toolkit 1.9 |
| Install time (`npm ci`)                                            | 4.19 s                                     | 4.90 s                                               |
| Build time (`npm run build`)                                       | 2.32 s                                     | 4.56 s                                               |
| JavaScript, raw / gzipped                                          | 162,560 B / 50,222 B                       | 187,013 B / 60,650 B                                 |
| CSS, raw / gzipped                                                 | 2,689 B / 1,024 B                          | 2,417 B / 992 B                                      |
| Direct dependencies                                                | 6                                          | 10                                                   |
| `npm audit` vulnerable packages (low / moderate / high / critical) | 15 / 74 / 109 / 106 (304)                  | 14 / 48 / 34 / 6 (102)                               |
| Tests                                                              | 0                                          | 0                                                    |
| Lighthouse                                                         | not measured                               | not measured                                         |

Decision: [0004. Move the Redux code to Redux Toolkit](decisions/0004-move-to-redux-toolkit.md)

## 2026: CI, Cloudflare Pages and a tested engine

The GitHub Pages demo was blank since the repository's rename, and nothing checked a change before its merge. A GitHub Actions workflow now installs, tests and builds every pull request (#13). The app is deployed by Cloudflare Pages at https://calculator.issoufi.fr, and the old URL redirects there (#14). The calculator logic moved into a pure, tested engine, `src/features/calculator/engine.js`, which fixed chained, zero and decimal input (#15), and the phone layout was fixed (#18). commitlint and husky now check every commit message (#19).

Last commit measured: `8c6bd3d` (2026-10-20), the [baseline of the npm eras](#baseline-of-the-npm-eras). The component clean-up of #21 followed, up to `6b36056`.

| Figure                                                             | Before                                               | After                                                                  |
| ------------------------------------------------------------------ | ---------------------------------------------------- | ---------------------------------------------------------------------- |
| Stack                                                              | `react-scripts` 5.0.1, React 18.2, Redux Toolkit 1.9 | unchanged, plus GitHub Actions, Cloudflare Pages, commitlint and husky |
| Install time (`npm ci`)                                            | 4.90 s                                               | 5.73 s                                                                 |
| Build time (`npm run build`)                                       | 4.56 s                                               | 3.62 s                                                                 |
| JavaScript, raw / gzipped                                          | 187,013 B / 60,650 B                                 | 188,515 B / 61,179 B                                                   |
| CSS, raw / gzipped                                                 | 2,417 B / 992 B                                      | 3,050 B / 1,186 B                                                      |
| Direct dependencies                                                | 10                                                   | 14 (9 + 5 development)                                                 |
| `npm audit` vulnerable packages (low / moderate / high / critical) | 14 / 48 / 34 / 6 (102)                               | 14 / 47 / 33 / 5 (99)                                                  |
| Tests                                                              | 0                                                    | 445                                                                    |
| CI duration                                                        | no CI                                                | 45 s                                                                   |
| Lighthouse (mobile)                                                | not measured                                         | 100 / 90 / 100 / 82                                                    |

Decisions:

- [0005. Check every pull request with GitHub Actions](decisions/0005-run-ci-with-github-actions.md)
- [0006. Deploy to Cloudflare Pages at calculator.issoufi.fr](decisions/0006-deploy-to-cloudflare-pages.md), which supersedes 0003
- [0007. Lint commit messages with commitlint and husky](decisions/0007-lint-commit-messages-with-commitlint.md)

## 2026: Vite, Vitest, pnpm and ESLint

Create React App was no longer maintained, and its toolchain held almost every audit advisory of the project. Vite now builds the app and serves it in development, Vitest runs the app tests with Testing Library 16 and user-event 14, pnpm installs the dependencies, and ESLint lints the code in the CI (#4). The app is unchanged: the same tests pass, and the page looks the same.

The Before column is `6b36056`, the last commit of the previous era, measured in alternation with the After column on the same machine, so that the load of the machine weighs on both alike.

| Figure                                   | Before                                                 | After                                            |
| ---------------------------------------- | ------------------------------------------------------ | ------------------------------------------------ |
| Stack                                    | `react-scripts` 5.0.1 (webpack 5, Babel, Jest 27), npm | Vite 8.3, Vitest 5.0, pnpm 12.14, ESLint 9.39    |
| Install time                             | 5.89 s (`npm ci`)                                      | 0.94 s (`pnpm install --frozen-lockfile`)        |
| Build time                               | 4.08 s (`npm run build`)                               | 0.23 s (`pnpm build`)                            |
| Dev server start                         | 3.17 s (`npm start`)                                   | 0.26 s (`pnpm start`)                            |
| JavaScript, raw / gzipped                | 188,498 B / 61,168 B                                   | 184,646 B / 60,829 B                             |
| CSS, raw / gzipped                       | 3,036 B / 1,175 B                                      | 2,733 B / 1,080 B                                |
| Direct dependencies                      | 14 (9 + 5 development)                                 | 23 (5 + 18 development)                          |
| Audit (low / moderate / high / critical) | `npm audit`: 14 / 47 / 33 / 5 (99 packages)            | `pnpm audit`: 0 / 1 / 0 / 0 (1 advisory), then 0 |
| Tests                                    | 451: 187 Node.js test runner, 264 Jest                 | 451: 187 Node.js test runner, 264 Vitest         |
| Test suite time                          | 3.26 s                                                 | 3.94 s                                           |
| CI duration                              | 29 s                                                   | 30 s, with the lint step added                   |
| Lighthouse (mobile, local build)         | 99 / 90 / 100 / 90                                     | 97 / 90 / 100 / 90                               |

- The build is more than ten times faster, and its hashed files moved from `build/static/` to `build/assets/`. The dev server starts faster too, though Vite compiles each module when the browser asks for it, where webpack compiled the whole app before serving it.
- The test suite takes 0.7 s longer: Vitest reports that setting jsdom up for the 9 test files takes about 70% of its run.
- Lighthouse's performance score went from 99 to 97: Chrome fetches the module script of Vite at a high priority, where the deferred script of Create React App had a low one, and the simulated throttling of Lighthouse counts its download before the first paint (0.75 s before, 1.80 s after). The largest paint is unchanged, at 2.25 s.
- The CSS lost its `-webkit-` prefixes and the `100vh` fallback of `100dvh`: the build targets the browsers of [Baseline Widely available](https://web.dev/baseline) (Chrome and Edge 111, Firefox 114, Safari 16.4), where Create React App followed the `browserslist` query `>0.2%, not dead`.
- After the migration, `pnpm audit` reported one moderate advisory, in `@babel/runtime`, a dependency of Redux and Testing Library. The last commit of the pull request refreshed that transitive dependency in the lockfile, which brings the advisories to 0.

Decisions:

- [0008. Build the app with Vite](decisions/0008-move-to-vite.md), which supersedes 0001
- [0009. Run the tests with Vitest](decisions/0009-move-to-vitest.md)
- [0010. Install the dependencies with pnpm](decisions/0010-move-to-pnpm.md)

## 2026: TypeScript

The app was written in JavaScript, and nothing checked the state, the action payloads or the props that cross its modules. Every file of `src/` is now written in TypeScript, checked in strict mode by `pnpm typecheck` in the CI, with typed Redux actions and typed hooks to read and update the store (#5). The app is unchanged: the same tests pass, and the page looks the same.

The Before column is `9aeb689`, the last commit of the previous era, measured in alternation with the After column on the same machine. Other builds loaded the machine during the runs (a load average of 13 to 17 on 8 cores), so the times are higher than those of the previous era: compare the two columns of this table, not the eras.

| Figure                           | Before                                                    | After                                                                     |
| -------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------- |
| Stack                            | JavaScript, Vite 8.3, Vitest 5.0, pnpm 12.14, ESLint 9.39 | TypeScript 6.0 in strict mode, typescript-eslint 8.71; the rest unchanged |
| Install time                     | 0.93 s                                                    | 1.63 s                                                                    |
| Build time                       | 0.28 s                                                    | 0.40 s                                                                    |
| Dev server start                 | 0.38 s                                                    | 0.52 s                                                                    |
| Type check time                  | no type check                                             | 1.19 s (`pnpm typecheck`)                                                 |
| Lint time                        | 0.95 s                                                    | 1.97 s                                                                    |
| JavaScript, raw / gzipped        | 184,646 B / 60,829 B                                      | 184,748 B / 60,919 B                                                      |
| CSS, raw / gzipped               | 2,733 B / 1,080 B                                         | 2,733 B / 1,080 B                                                         |
| Direct dependencies              | 23 (5 + 18 development)                                   | 27 (5 + 22 development)                                                   |
| Audit (`pnpm audit`)             | 0 advisories                                              | 0 advisories                                                              |
| Tests                            | 451: 187 Node.js test runner, 264 Vitest                  | 454: 187 Node.js test runner, 267 Vitest                                  |
| Test suite time                  | 6.00 s                                                    | 7.23 s                                                                    |
| CI duration                      | 23 s                                                      | 33 s, with the type check step added (1 s)                                |
| Lighthouse (mobile, local build) | 97 / 90 / 100 / 90                                        | 97 / 90 / 100 / 90                                                        |

- Vite and Vitest strip the types without checking them, so the build, the dev server and the tests do the same work as before; their runs overlap from one column to the other. The test suite has 2 more files, for the typed hooks, and Vitest sets jsdom up for each one.
- The CI runs the type check, a new step, and the lint takes twice as long, since typescript-eslint parses each file with the TypeScript parser.
- The script grows by 102 B, the error that `src/index.tsx` throws when the page has no `#root` element: the types themselves leave nothing in the build.
- The install takes longer: typescript-eslint adds 17 packages, and TypeScript 6.0, a JavaScript package, replaces the native binary of TypeScript 7.0 that the configuration loader of commitlint pulled before.

Decision: [0011. Write the app in TypeScript, in strict mode](decisions/0011-move-to-typescript.md)

## 2026: React 19, Redux Toolkit 2 and React Redux 9

React, Redux Toolkit and React Redux were a major version behind. React and React DOM moved to 19.3, Redux Toolkit to 2.13 and React Redux to 9.3, and the direct `redux` dependency was removed, since Redux Toolkit brings Redux 5 itself (#6). The typed hooks of the store now use the `withTypes` API of React Redux 9. The app is unchanged: the same tests pass, without new warnings, and the page looks the same.

The Before column is `3fa976a`, the last commit of the previous era, measured on 2026-10-21 in alternation with the After column on the same machine, with the measuring tool and the method of the [introduction](#evolution).

| Figure                           | Before                                                  | After                                                                                                                      |
| -------------------------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Stack                            | React 18.2, Redux Toolkit 1.9, React Redux 8.1, Redux 4 | React 19.3, Redux Toolkit 2.13, React Redux 9.3 (Redux 5 through Redux Toolkit)                                            |
| Install time                     | 0.9 s (0.9, 0.9, 1.1)                                   | 1.0 s (1.0, 0.9, 1.1)                                                                                                      |
| Build time                       | 0.2 s (2.0, 0.2, 0.2)                                   | 0.2 s (1.4, 0.2, 0.2)                                                                                                      |
| Dev server start                 | 0.2 s (0.2, 0.2, 0.2)                                   | 0.2 s (0.2, 0.2, 0.2)                                                                                                      |
| JavaScript, raw / gzipped        | 184,748 B / 60,946 B                                    | 253,823 B / 80,752 B                                                                                                       |
| CSS, raw / gzipped               | 2,733 B / 1,063 B                                       | 2,733 B / 1,063 B                                                                                                          |
| Direct dependencies              | 27 (5 + 22 development)                                 | 26 (4 + 22 development)                                                                                                    |
| Audit (`pnpm audit`)             | 0 advisories                                            | 0 advisories                                                                                                               |
| Tests                            | 454                                                     | 454                                                                                                                        |
| Test suite time                  | 3.9 s (3.9, 7.9, 2.3)                                   | 4.3 s (5.8, 4.3, 2.3)                                                                                                      |
| CI duration                      | 33 s                                                    | 29 s, of which 27 s for the job that lints, checks the types, tests and builds (run 39554036750 of the pull request of #6) |
| Lighthouse (mobile, local build) | 97 / 90 / 100 / 90                                      | 95 / 90 / 100 / 90                                                                                                         |

- The script grows by 69,075 B raw and 19,806 B gzipped, mostly from React DOM 19: its share of the mapped code of the source map goes from 72% to 83%, while Redux Toolkit 2 and React Redux 9 shrink and drop `@babel/runtime`, `hoist-non-react-statics` and `react-is` from the build.
- Lighthouse's performance score goes from 97 to 95 (runs 98, 97, 97 before; 95, 95, 96 after): the simulated throttling of Lighthouse downloads and parses the larger script before the first paint.
- The install, build, dev server and test times overlap from one column to the other.

## 2026: Dependabot proposes the updates

Every update was found and made by hand (#33). `.github/dependabot.yml` now runs weekly updates of the npm packages, with the minor and patch updates grouped and each major apart, and of the GitHub Actions, all grouped, after a cooldown of 7 days that matches `minimumReleaseAge` (#39).

The Before column is `12e2cf7`, the base of the pull request, and the After column its merge `efbb2ba`, measured on 2026-11-01 as the [introduction](#evolution) tells.

| Figure              | Before                                   | After                                                            |
| ------------------- | ---------------------------------------- | ---------------------------------------------------------------- |
| Dependency updates  | by hand                                  | weekly pull requests, 7 days after a release                     |
| Direct dependencies | 26 (4 + 22 development)                  | 26 (4 + 22 development)                                          |
| Tests               | 557: 187 Node.js test runner, 370 Vitest | 562: 192 Node.js test runner, 370 Vitest                         |
| CI duration         | 39 s (run 39570202171)                   | 45 s (run 39599068182 of the pull request, one run of each side) |

- 4 of the 5 new tests lint the titles of Dependabot, and the fifth checks that a Dependabot commit is ignored through its sign-off.
- The build is unchanged: 255,456 B raw and 81,288 B gzipped for the script, on both commits.
- Dependabot opened its first pull request on 2026-11-11, for the GitHub Actions, and its first npm ones on 2026-12-02, once it installed the Node.js of `.nvmrc` (see #79 and #94).

Decision: [0021. Propose dependency updates with Dependabot](decisions/0021-add-dependabot.md)

## 2026: smoke tests of the production build in Chromium

The unit tests run in jsdom, which does no layout, so the layout bugs of #8 and #34 were found by hand. Playwright 1.64 now runs 4 smoke tests in Chromium against the production build served by `vite preview`, locally with `pnpm test:e2e` and on every pull request (#42).

The Before column is `e44fdcf`, the base of the pull request, measured on 2026-10-23 in alternation with the After column on the same machine, with the measuring tool and the method of the [introduction](#evolution).

| Figure               | Before                                                                                           | After                                                                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stack                | React 19.3, Redux Toolkit 2.13, React Redux 9.3                                                  | unchanged, plus Playwright 1.64 with the Chromium headless shell                                                                                  |
| Install time         | 0.6 s (0.6, 0.6, 0.6)                                                                            | 0.7 s (0.7, 0.7, 0.6)                                                                                                                             |
| Direct dependencies  | 26 (4 + 22 development)                                                                          | 27 (4 + 23 development)                                                                                                                           |
| Audit (`pnpm audit`) | 0 advisories                                                                                     | 0 advisories                                                                                                                                      |
| Tests                | 562: 192 Node.js test runner, 370 Vitest                                                         | the same 562, plus 4 smoke tests in Chromium                                                                                                      |
| CI duration          | 43 s, of which 40 s for the job that lints, checks the types, tests and builds (run 39738248551) | 49 s, of which 45 s for the job that lints, checks the types, tests, builds and runs the smoke tests (run 39907529315 of the pull request of #42) |

- The CI caches the 108 MB of the headless shell and its FFmpeg build under the Playwright version: a miss downloads them in about 4 s, a hit restores them in under 2 s.
- The build, its size and the unit tests are unchanged: Playwright is a development dependency that the app does not import.

Decision: [0012. Smoke test the production build in Chromium with Playwright](decisions/0012-add-playwright-smoke-tests.md)

## 2026: security headers

The site sent no Content-Security-Policy, no HSTS and no frame protection (#46). `public/_headers` now sends them on every response, the 404 page included, and a Playwright spec reads that file from the build, then serves both pages under its headers in Chromium, where a violation fails the test (#51).

The Before column is `d215782`, the base of the pull request, and the After column its merge `83ac239`, measured on 2026-11-01 as the [introduction](#evolution) tells.

| Figure              | Before                       | After                                                            |
| ------------------- | ---------------------------- | ---------------------------------------------------------------- |
| Security headers    | none                         | Content-Security-Policy, HSTS, Permissions-Policy                |
| Direct dependencies | 27 (4 + 23 development)      | 27 (4 + 23 development)                                          |
| Tests               | 562, and 12 Playwright tests | the same 562, and 16 Playwright tests                            |
| End-to-end time     | 3.3 s (3.5, 3.3, 2.8)        | 3.2 s (3.2, 3.6, 3.1)                                            |
| CI duration         | 48 s (run 39921086371)       | 45 s (run 39927250956 of the pull request, one run of each side) |

- The end-to-end time is `pnpm exec playwright test --workers=1`, wall clock. It overlaps from one column to the other.
- The script is unchanged: 255,456 B raw and 81,288 B gzipped, on both commits.

Decision: [0022. Send the security headers from `public/_headers`](decisions/0022-add-security-headers.md)

## 2026: the Live check

The CI proves a commit, not the site that visitors reach (#62). A scheduled workflow now reads `calculator.issoufi.fr` with `curl` and `jq`: the status and title of the page, its Content-Security-Policy, its hashed assets, the manifest and a 404 (#64). GitHub delays and drops scheduled runs, so the check is periodic, not continuous (#83). A failed deployment left the site serving its previous build, and 17 runs up to 2026-11-01 stayed green after `4475253`, so a second step now reads the `Cloudflare Pages` check run of the head of `master` (#99).

The Before column is `9cc91a8`, the base of the pull request of #64, and the After column its merge `0fd766e`, measured on 2026-11-01 as the [introduction](#evolution) tells.

| Figure              | Before                                   | After                                                            |
| ------------------- | ---------------------------------------- | ---------------------------------------------------------------- |
| Check of production | none                                     | a cron at minute 17 of each hour                                 |
| Direct dependencies | 27 (4 + 23 development)                  | 27 (4 + 23 development)                                          |
| Tests               | 563: 192 Node.js test runner, 371 Vitest | 592: 221 Node.js test runner, 371 Vitest                         |
| CI duration         | 44 s (run 40078052229)                   | 45 s (run 40135862436 of the pull request, one run of each side) |

- The 29 new tests run the script against a fake site.
- The deployment step (#99) goes from 661 tests at `16959ce`, its Before, to 694 at `03eb52c`, its merge: 33 more for the Node.js test runner, 277 in all. Its pull request ran in 52 s (run 41235282111), against 58 s for `16959ce` (run 41293535800).
- A scheduled run took 7 to 11 s over the last 15 runs before that step.

Decision: [0023. Check the production site from a scheduled workflow](decisions/0023-add-live-check.md)

## 2026: Prettier formats every file

ESLint checked no layout, so stray spaces and mixed indents passed the CI (#44). Prettier 3.9 now formats the code and the docs, `pnpm format:check` fails the CI on a file it would format, and one commit, skipped by `git blame`, formatted the whole repository (#55).

The Before column is `c0b6363`, the base of the pull request, measured on 2026-10-28 in alternation with the After column on the same machine, with the measuring tool and the method of the [introduction](#evolution).

| Figure               | Before                                   | After                                                     |
| -------------------- | ---------------------------------------- | --------------------------------------------------------- |
| Stack                | no formatter                             | Prettier 3.9, and `eslint-config-prettier` last in ESLint |
| Install time         | 0.5 s (0.6, 0.5, 0.5)                    | 0.5 s (0.5, 0.5, 0.6)                                     |
| Direct dependencies  | 27 (4 + 23 development)                  | 29 (4 + 25 development)                                   |
| Audit (`pnpm audit`) | 0 advisories                             | 0 advisories                                              |
| `pnpm format:check`  | no such check                            | 0.6 s (0.7, 0.6, 0.6)                                     |
| Tests                | 636: 221 Node.js test runner, 415 Vitest | the same 636                                              |
| CI duration          | see the pull request of #55              | see the pull request of #55                               |

- The formatting commit changed 71 files, with 1,198 lines added and 929 removed; the build, its size (255,867 B raw and 81,629 B gzipped for the script, before and after) and the tests are unchanged.
- `pnpm format:check` was timed apart, with `/usr/bin/time -p`, on the After only.

Decision: [0013. Format the code and the docs with Prettier](decisions/0013-add-prettier.md)

## 2026: the pre-commit hook

A forgotten `pnpm format` failed the CI after the push (#74). A husky hook now formats the staged files through the API of Prettier, the staged and the disk versions apart, so a partly staged file keeps its unstaged lines out of the commit (#77).

The Before column is `fb4b080`, the base of the pull request, and the After column its merge `13aa28a`, measured on 2026-11-01 as the [introduction](#evolution) tells.

| Figure                  | Before                                   | After                                                            |
| ----------------------- | ---------------------------------------- | ---------------------------------------------------------------- |
| Formatting of a commit  | by hand, then `pnpm format:check` in CI  | the hook, and the same check in CI                               |
| Hook on one staged file | no hook                                  | 0.10 s (0.11, 0.10, 0.10)                                        |
| Direct dependencies     | 29 (4 + 25 development)                  | 29 (4 + 25 development)                                          |
| Tests                   | 636: 221 Node.js test runner, 415 Vitest | 659: 244 Node.js test runner, 415 Vitest                         |
| CI duration             | 48 s (run 40701794456)                   | 39 s (run 40703456527 of the pull request, one run of each side) |

- The hook was timed at `4475253`, with `node scripts/commits/pre-commit.mjs`.
- The script and its specs are 563 added lines, and no dependency.

Decision: [0024. Format the staged files before a commit](decisions/0024-format-staged-files-before-a-commit.md)

## 2026: accessibility tests with axe

An accessibility problem only showed in a manual audit (#86). `@axe-core/playwright` 4.14 now checks the calculator and the 404 page of the production build in Chromium, at a phone and a laptop width, with no rule excluded (#87).

The Before column is `c934b74`, the base of the pull request, and the After column its merge `4475253`, measured on 2026-11-01 as the [introduction](#evolution) tells.

| Figure              | Before                       | After                                                            |
| ------------------- | ---------------------------- | ---------------------------------------------------------------- |
| Install time        | 0.5 s (0.6, 0.5, 0.5)        | 0.5 s (0.5, 0.5, 0.5)                                            |
| Direct dependencies | 29 (4 + 25 development)      | 30 (4 + 26 development)                                          |
| Tests               | 661, and 17 Playwright tests | the same 661, and 21 Playwright tests                            |
| End-to-end time     | 3.1 s (3.4, 3.1, 3.1)        | 4.9 s (5.2, 4.9, 4.3)                                            |
| CI duration         | 116 s (run 40710482613)      | 53 s (run 40711144742 of the pull request, one run of each side) |

- The end-to-end time is `pnpm exec playwright test --workers=1`, wall clock: the 4 axe tests add 1.8 s.
- The build is unchanged: 255,645 B raw and 81,308 B gzipped for the script, on both commits.

Decision: [0025. Test the accessibility of the build with axe](decisions/0025-test-accessibility-with-axe.md)

## 2026: Node.js 26

Node.js 24 entered maintenance on 2026-10-20, and Node.js 26 became the Active LTS on 2026-10-28. `.nvmrc` now holds `26`, which the CI and the Cloudflare Pages build read, the `engines` field of `package.json` declares it, and `engineStrict` makes `pnpm install` fail on an older Node.js; no dependency changed (#89).

The Before column is `4475253`, the base of the pull request, measured on 2026-10-28 with Node.js 24.22.0, in alternation with the After column, measured with Node.js 26.13.0, on the same machine, with the measuring tool and the method of the [introduction](#evolution).

| Figure                    | Before                                   | After                       |
| ------------------------- | ---------------------------------------- | --------------------------- |
| Stack                     | Node.js 24.22.0                          | Node.js 26.13.0             |
| Install time              | 0.5 s (0.5, 0.6, 0.5)                    | 0.6 s (0.6, 0.6, 0.6)       |
| Build time                | 0.2 s (0.8, 0.2, 0.2)                    | 0.2 s (0.7, 0.2, 0.2)       |
| JavaScript, raw / gzipped | 255,645 B / 81,502 B                     | the same                    |
| CSS, raw / gzipped        | 3,140 B / 1,200 B                        | the same                    |
| Audit (`pnpm audit`)      | 0 advisories                             | 0 advisories                |
| Tests                     | 661: 244 Node.js test runner, 417 Vitest | the same 661                |
| Test suite time           | 9.1 s (9.5, 9.1, 9.0)                    | 8.5 s (8.8, 8.5, 8.4)       |
| CI duration               | see the pull request of #89              | see the pull request of #89 |

Decision: [0014. Move to Node.js 26, the Active LTS](decisions/0014-move-to-node-26.md)

## 2026: ESLint 10 and @eslint-react

ESLint 9 was no longer supported, and `eslint-plugin-react` did not accept ESLint 10. ESLint 10 now lints the code, `@eslint-react/eslint-plugin` checks the React rules in place of `eslint-plugin-react`, and `eslint-plugin-react-hooks` still checks the hooks (#22). TypeScript stays on 6.0 until typescript-eslint accepts TypeScript 7. Since #183, `tsc` is TypeScript 7.0, and the tools that import `typescript` get the API of TypeScript 6.0 ([decision 0029](decisions/0029-check-the-types-with-typescript-7.md)).

The Before column is `9b264f6`, the base of the pull request when it was measured, on 2026-12-08, in alternation with the After column, the same commit with the change, on the same machine, with the method of the [introduction](#evolution).

| Figure                    | Before                                       | After                                            |
| ------------------------- | -------------------------------------------- | ------------------------------------------------ |
| Stack                     | ESLint 9.39, `eslint-plugin-react` 7.37      | ESLint 10.16, `@eslint-react/eslint-plugin` 5.30 |
| Install time              | 0.7 s (0.7, 0.7, 0.7)                        | 0.6 s (0.6, 0.9, 0.6)                            |
| Lint time (`pnpm lint`)   | 3.2 s (3.3, 2.8, 3.2)                        | 3.1 s (2.9, 3.1, 3.1)                            |
| Rules on an app file      | 99                                           | 143                                              |
| Packages of the lockfile  | 482                                          | 376                                              |
| Direct dependencies       | 30 (4 + 26 development)                      | the same 30                                      |
| Audit (`pnpm audit`)      | 1 low advisory (`minimatch`)                 | 0 advisories                                     |
| JavaScript, raw / gzipped | 257,001 B / 81,314 B (`index-DfL0L7KW.js`)   | the same file                                    |
| Tests                     | 2,657: 614 Node.js test runner, 2,043 Vitest | the same 2,657                                   |
| CI duration               | see the pull request of #22                  | see the pull request of #22                      |

- The lint reports one warning, which it did not before: `useSheetDrag` calls no hook, yet its name starts with `use`.

Decision: [0020. Lint React with @eslint-react, on ESLint 10](decisions/0020-lint-react-with-eslint-react-on-eslint-10.md)

## 2026: a service worker opens the app offline

The manifest made the calculator installable, but without a network the installed app showed the offline page of the browser. The build now writes a service worker, `sw.js`, from a Vite plugin of the repository: it caches the files that the app loads, serves the page from the network first so that each deployment shows on the next visit, and answers from its cache without a network. The app registers it through a Trusted Types policy, which the Content-Security-Policy requires; no dependency was added (#68).

The Before column is `6fcf8db`, the base of the pull request, measured on 2026-12-08 in a detached worktree, in alternation with the After column, the same commit with the change, on the same machine, with the method of the [introduction](#evolution).

| Figure                                           | Before                                                         | After                                                             |
| ------------------------------------------------ | -------------------------------------------------------------- | ----------------------------------------------------------------- |
| Stack                                            | no service worker                                              | a service worker written by the build (`scripts/service-worker/`) |
| Reload without a network after a first visit     | fails with `net::ERR_INTERNET_DISCONNECTED`                    | loads from the cache of the worker and computes `2+3*4=` to 20    |
| Build time                                       | 0.28 s (0.87, 0.28, 0.28)                                      | 0.29 s (0.39, 0.29, 0.28)                                         |
| JavaScript, raw / gzipped                        | 257,769 B / 81,545 B (`index-Cun39bd4.js`)                     | 258,379 B / 81,816 B (`index-BzE2UAgl.js`)                        |
| CSS, raw / gzipped                               | 22,896 B / 5,083 B                                             | the same file                                                     |
| Service worker, raw / gzipped                    | none                                                           | 3,490 B / 1,371 B (`sw.js`)                                       |
| Files cached by the worker, raw / gzipped        | none                                                           | 28 files, 601,628 B / 318,095 B                                   |
| Received by the worker on the first visit        | none                                                           | 217,898 B from `vite preview`, which compresses with gzip         |
| Lighthouse 12.8.2 (mobile), local `vite preview` | performance 97, accessibility 100, best practices 100, SEO 100 | the same scores                                                   |
| Direct dependencies                              | 30 (4 + 26 development)                                        | the same 30                                                       |
| Tests                                            | 2,771: 614 Node.js test runner, 2,157 Vitest                   | 2,834: 666 Node.js test runner, 2,168 Vitest                      |
| End-to-end tests                                 | 389 Playwright tests in Chromium (18 files)                    | 394 (19 files)                                                    |
| CI duration                                      | see the pull request of #68                                    | see the pull request of #68                                       |

- Lighthouse 12 has no PWA category, which Lighthouse 11 had: the offline reload replaces its audit. The three runs of each column gave the same scores, on `vite preview`; the production site, measured in the [current state](#current-state), scores 100 in performance.
- The reload without a network and the bytes received by the worker were measured with Playwright 1.64 and its Chromium: a first visit, a wait for the worker to control the page, then the context set offline and the page reloaded. The worker revalidates the files that the page already loaded by their `ETag`, and downloads the others, mostly the PNG icons (151,318 B).
- The script grew by 610 B raw: the registration of the worker and its Trusted Types policy.

Decision: [0026. Open the app offline with a hand-written service worker](decisions/0026-open-the-app-offline-with-a-service-worker.md)

## 2026: the neon redesign

The calculator took the look and the features of the mockups of a designer agent, in the tickets T1 to T12 of the redesign (#107 to #118), from 2026-12-06 to 2026-12-15: design tokens and self-hosted fonts, the app organized by feature with its side effects in Redux listeners, particles drawn on a canvas outside React, a history with notes, pins and a search, calculations shared as a link, a text or an image card, live sessions of up to four people in Durable Objects, and accounts with Better Auth and D1, whose history syncs entry by entry. One Cloudflare Worker now serves the site, its API and its sessions, in place of Cloudflare Pages. The [README](../README.md) shows the result in captures of the real app.

The Before column is `cec5fc5`, the `master` of 2026-12-06 before the first pull request of the redesign (#123); the After column is `0576fdf`, the `master` of 2026-12-15 when it was measured; the pull request of #118 changes no code of the app. The eras of [ESLint 10](#2026-eslint-10-and-eslint-react) and of the [service worker](#2026-a-service-worker-opens-the-app-offline), and [decision 0027](decisions/0027-write-the-slices-without-immer.md), landed between the two, so this table holds them too; their own tables isolate them.

Both were measured on 2026-12-15 in detached worktrees, on an Intel N150 with 4 cores, Ubuntu 26.04, Node.js 26.15.0 and pnpm 12.14.0, with the method of the [introduction](#evolution) but for the times: the machine ran the tests of other sessions at the same time, with a load average of 11 to 22 on its 4 cores, so the table gives no time, and its Lighthouse scores, measured later on a quieter machine, compare with each other only.

| Figure                                           | Before                                                                                | After                                                                                                             |
| ------------------------------------------------ | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Stack                                            | React 19.3, Redux Toolkit 2.13, React Redux 9.3, on Cloudflare Pages                  | the same, with Better Auth 1.7, on one Cloudflare Worker with Durable Objects and D1                              |
| Fonts                                            | Roboto when the system has it, else a sans-serif                                      | 5 self-hosted WOFF2 files, 55,260 B: Chakra Petch 400, 500 and 600, Sora 400 to 600, JetBrains Mono 400           |
| First page, JavaScript, raw / gzipped            | 255,950 B / 81,483 B, the entry script alone (`index-CO3Hhjt-.js`)                    | 300,481 B / 96,282 B: the entry script, 289,047 B / 91,461 B (`index-b3l4Q5O4.js`), and the 2 scripts it preloads |
| First page, CSS, raw / gzipped                   | 3,140 B / 1,217 B (`index-Bduf4zLO.css`)                                              | 25,808 B / 5,680 B (`index-BTQ-5cJ-.css`)                                                                         |
| Every script and stylesheet of the build         | the same 2 files                                                                      | 26 scripts, 426,622 B / 146,610 B, and 17 stylesheets, 94,542 B / 24,879 B                                        |
| Worker, raw / gzipped                            | none                                                                                  | 11 scripts, 1,797,838 B / 400,915 B, of which `index.js` 961,499 B / 235,518 B                                    |
| Lighthouse 12.8.2 (mobile), local `vite preview` | performance 99, accessibility 100, best practices 100, SEO 100, on each of the 3 runs | performance 88, 85 and 81, accessibility 100, best practices 100, SEO 100                                         |
| Direct dependencies                              | 30 (4 + 26 development)                                                               | 35 (5 + 30 development)                                                                                           |
| Packages of the lockfile                         | 482                                                                                   | 525                                                                                                               |
| Audit (`pnpm audit`)                             | 1 low advisory (`minimatch`)                                                          | 0 advisories                                                                                                      |
| Tests                                            | 744: 277 Node.js test runner, 467 Vitest (18 files)                                   | 5,611: 884 Node.js test runner, 4,727 Vitest (269 files)                                                          |
| End-to-end tests                                 | 22 Playwright tests in Chromium (5 files)                                             | 665 (28 files): 663 in Chromium and 2 on the development server                                                   |

- The sizes come from `wc -c` and `gzip -c` on the files of `build/assets/` and `build-worker/`, and the packages of the lockfile from `metadata.totalDependencies` of `pnpm audit --json`. The first page loads the files that `build/index.html` names: on the After column, the entry script, `utils-*.js` and `constants-*.js`, which it preloads, and the entry stylesheet. `pnpm check:budget`, which checks the script budget of [decision 0019](decisions/0019-organize-the-app-by-feature-and-self-host-the-fonts.md) after each build of the CI with its own compression, counts 96,354 B for the three scripts, 37 B under the budget of 96,391 B.
- The other 23 scripts are imported when the app needs them: the particle engine once the page shows, the history panel on a wide screen, the sessions, the sharing, the settings and the accounts when they open.
- The Worker bundles Better Auth and the SQL dialects of Kysely that it brings, most of the 1.8 MB; Cloudflare runs it on its servers, so no visitor downloads it.
- Lighthouse ran last, in alternation, once the load average of the machine fell under 3; it rose to 9 during the nine runs, which the production site of the [current state](#current-state) shared. Its performance score fell for two reasons:
  - The canvas of the ambient particles draws on the processor: the headless Chrome of the machine has no GPU. With `--force-prefers-reduced-motion` in `--chrome-flags`, which turns the particles off, a run on the production site found 0.9 s of work on the main thread instead of 4.5 s, a total blocking time of 80 ms instead of 290 ms, and performance 95 instead of 88, both at a load average of 9.
  - The After build goes through the Worker in `vite preview`, which sent its files uncompressed: 409 KiB, against 179 KiB from the production site for the same 15 requests. Its first contentful paint reads 3.0 to 3.3 s there, against 2.0 to 2.3 s on the production site, and 1.4 to 1.5 s for the Before column.

Decisions: [0015. Host the app and its server on one Cloudflare Worker](decisions/0015-host-the-app-and-its-server-on-one-cloudflare-worker.md), [0016. Run each shared session in a Durable Object, with the same engine as the browser](decisions/0016-run-each-shared-session-in-a-durable-object.md), [0017. Accounts with Better Auth and D1, social sign-in first](decisions/0017-accounts-with-better-auth-and-d1.md), [0018. Sync the history entry by entry, last write wins](decisions/0018-sync-the-history-entry-by-entry.md), [0019. Organize the app by feature, drive side effects from Redux, self-host the fonts](decisions/0019-organize-the-app-by-feature-and-self-host-the-fonts.md)

## Current state

Measured on 2026-12-15 on `0576fdf`, the `master` of that day, on an Intel N150 with 4 cores, Ubuntu 26.04, Node.js 26.15.0 and pnpm 12.14.0, the After column of the [neon redesign era](#2026-the-neon-redesign). The Lighthouse scores were measured the same day on the production site, which served the same files as the build of that commit (`index-b3l4Q5O4.js`, `utils-DSrWspwT.js`, `constants-AG3RRu5w.js` and `index-BTQ-5cJ-.css`).

| Figure                  | Value                                                                                                                                                                                               | How it was measured                                                                                                                                                                             |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stack                   | React 19.3, Redux Toolkit 2.13, React Redux 9.3, Better Auth 1.7, TypeScript 6.0, Vite 8.3, Vitest 5.0, Playwright 1.64, axe 4.14, Prettier 3.9, ESLint 10.16, Wrangler 4.168                       | the versions of `package.json`                                                                                                                                                                  |
| JavaScript              | the entry script 289,047 B raw and 91,461 B gzipped; the 26 scripts 426,622 B raw and 146,610 B gzipped                                                                                             | `wc -c` and `gzip -c <file> \| wc -c` on `build/assets/index-*.js`, the entry script, then on each `build/assets/*.js`                                                                          |
| CSS                     | the entry stylesheet 25,808 B raw and 5,680 B gzipped; the 17 stylesheets 94,542 B raw and 24,879 B gzipped                                                                                         | the same on `build/assets/index-*.css`, the entry stylesheet, then on each `build/assets/*.css`                                                                                                 |
| First page, JavaScript  | the entry script, `utils-*.js` and `constants-*.js`, 300,481 B raw and 96,282 B gzipped, of which `utils-*.js` 10,333 B raw and 4,277 B gzipped, and `constants-*.js` 1,101 B raw and 544 B gzipped | the same on the two scripts that `build/index.html` preloads, then the sums with the entry script, each file gzipped alone, as the budget adds them                                             |
| First page, in all      | the 3 scripts and the entry stylesheet, 326,289 B raw and 101,962 B gzipped                                                                                                                         | the sums of the four files that `build/index.html` names, each file gzipped alone                                                                                                               |
| Fonts                   | 5 WOFF2 files, 55,260 B                                                                                                                                                                             | `wc -c` on `build/fonts/**/*.woff2`                                                                                                                                                             |
| Worker                  | 11 scripts, 1,797,838 B raw and 400,915 B gzipped, of which `index.js` 961,499 B raw and 235,518 B gzipped                                                                                          | the same on each `build-worker/**/*.js`                                                                                                                                                         |
| Test suite              | 5,611 tests: 884 Node.js test runner, 4,727 Vitest (269 files)                                                                                                                                      | `pnpm test`, which passed them all                                                                                                                                                              |
| End-to-end tests        | 665 Playwright tests (28 files), 663 in Chromium and 2 on the development server, among them 110 accessibility, 68 visual, 16 security header and 6 smoke tests                                     | `pnpm exec playwright test --list`; the CI runs them on each pull request                                                                                                                       |
| Direct dependencies     | 5 dependencies, 30 development dependencies                                                                                                                                                         | the keys of `package.json`                                                                                                                                                                      |
| `pnpm audit` advisories | none                                                                                                                                                                                                | `pnpm audit --json`, `metadata.vulnerabilities`                                                                                                                                                 |
| Lighthouse (mobile)     | performance 97, 93 and 96, accessibility 100, best practices 100, SEO 100                                                                                                                           | `npx lighthouse@12.8.2 https://calculator.issoufi.fr` in headless Chrome 159, default mobile settings, with `--no-sandbox`, which the machine needs; three runs at a load average of 2.7 to 7.3 |

- The build splits the app. The first page loads the four files that `build/index.html` names: the entry script, `utils-*.js` and `constants-*.js`, which it preloads, and the entry stylesheet. The 23 other scripts and the 16 other stylesheets, of the history, the settings, the sharing, the sessions, the accounts and the effects, are imported dynamically, when the app needs them. Some load as soon as the app mounts, as the requests of the Chromium of Playwright 1.64 show: the particle engine (`createEffectsRuntime-*.js` and `createSparks-*.js`), and on a screen 1,440 px wide, not 375 px, the content of the history panel (`HistoryContent-*.js` and its stylesheet). The rows of the first page leave them out, as the budget does. The fonts of `public/fonts/`, which the entry stylesheet declares, and the images are not counted either: the fonts have their own budget, in [Styles and fonts](styles-and-fonts.md).
- The JavaScript of the first page is what the script budget of the redesign measures, 96,391 B gzipped at most ([decision 0019](decisions/0019-organize-the-app-by-feature-and-self-host-the-fonts.md)): since the build moves the code that the chunks share into scripts of its own, the budget adds the gzipped sizes of the scripts that the page loads (J134 of [`ECARTS.md`](design/refonte-neon/ECARTS.md)). On `0576fdf`, `pnpm check:budget` counts 96,354 B for the three, 37 B under it, with its own compression. Since #263 ([decision 0027](decisions/0027-write-the-slices-without-immer.md)), `pnpm check:budget` measures them after each build of the CI, which fails above the budget.
- Vite prints 92.52 kB for the gzipped entry script, with its own compression: compare it with no other figure.
- The measuring tool of the eras gzipped with the level 6 of the zlib of Node.js, a few bytes from `gzip -c`: the stylesheet of the [Node.js 26 era](#2026-nodejs-26) weighs 1,200 B there and 1,217 B with `gzip -c`. Compare a gzipped size within one table only.
- Lighthouse ran on the production site, as for the baseline of the npm eras, where the baseline of the TypeScript era ran on the local `build/`: compare these scores with those of the [baseline of the npm eras](#baseline-of-the-npm-eras).
- Performance reads 93 to 97, where it read 100 on 2026-12-08 on the Apple M3 of the previous current state, which has a GPU. On this machine, the canvas of the ambient particles draws on the processor, and the main thread works 2.5 to 4.2 s, with a total blocking time of 50 to 180 ms, against 0 ms on 2026-12-08 ([neon redesign era](#2026-the-neon-redesign)). The first contentful paint, 2.0 to 2.3 s, and the largest, 2.1 to 2.4 s, come later than the 1.4 s of 2026-12-08 on the Apple M3, since Lighthouse slows the processor down by 4 from its own speed. Accessibility, best practices and SEO read 100, as on 2026-12-08.
- Performance read 90 on 2026-11-01, from a Speed Index of 13 to 34 s (#100). On 2026-12-08 the Speed Index reads 1.4, 1.5 and 1.4 s, as fast as the largest contentful paint, and the total blocking time 0 ms.
- That Speed Index of 2026-11-01 came from the measure, not from the page (#100). Later on 2026-12-08, when the site served `index-wh_ClXYk.js`, three more runs in headless Chrome read a Speed Index of 1.6, 1.4 and 1.4 s, against a largest contentful paint of 1.4 s, and three runs in headed Chrome, `npx lighthouse@12.8.2 https://calculator.issoufi.fr` without `--chrome-flags="--headless=new"`, read 1.6 s each, against 1.9, 1.7 and 1.8 s. The filmstrip of the headed runs shows the whole calculator in its first painted frame, at 375 ms in the last two runs and at 750 ms in the first, whose frame of 375 ms is still blank; after it, only the ambient particles of the background move, too small to raise the Speed Index above the first contentful paint. The headed runs scored 94, 99 and 99 for performance, the first one with a total blocking time of 249 ms.
- The page of 2026-11-01 does not bring the 13 to 34 s back either: in headless Chrome, the build of `1132d01`, the `master` of that day, served by `python3 -m http.server`, read 2.1 s on each of three runs, and the Cloudflare Pages preview of `75cf403`, merged that day with the same screen, read 1.0, 1.2 and 1.2 s. The reports of 2026-11-01 were not kept, so what raised the Speed Index that day stays unknown; their total blocking time of 0 ms and their largest contentful paint of 1.3 to 1.4 s already pointed at the measure rather than the page.
- The entry script grew by 104,299 B raw since the baseline of the TypeScript era: 69,075 B in the [React 19 era](#2026-react-19-redux-toolkit-2-and-react-redux-9), mostly from React DOM 19, and 33,097 B in the [neon redesign era](#2026-the-neon-redesign).

## Baseline of the TypeScript era (#5)

Measured on 2026-10-20 on the pull request of #5, on an Apple M3 with 8 cores, macOS (Darwin 25.6.0), Node.js 24.22.0 and pnpm 12.14.0, with a load average of 13 to 17 from other builds. Each timed command ran six times, in two rounds that alternate with the previous era, with `/usr/bin/time -p` except the dev server (see its row); the table keeps the median.

| Figure                  | Value                                                                          | How it was measured                                                                                                                                                    |
| ----------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Install time            | 1.63 s (runs: 1.75, 1.90, 1.51, 1.81, 1.03, 1.11 s)                            | `pnpm install --frozen-lockfile` after deleting `node_modules`, with a warm pnpm store                                                                                 |
| Build time              | 0.40 s (runs: 1.75, 0.35, 0.45, 1.22, 0.19, 0.24 s)                            | `pnpm build` after deleting `build/` and `node_modules/.vite`                                                                                                          |
| Dev server start        | 0.52 s (runs: 0.52, 0.62, 0.39, 0.29, 0.52, 0.55 s)                            | a Node.js script that polls the server every 50 ms, from the launch of `vite` until it serves the page and `src/index.tsx`; `node_modules/.vite` kept between the runs |
| Type check time         | 1.19 s (runs: 1.41, 1.13, 1.07, 1.29, 1.25, 1.04 s)                            | `pnpm typecheck`                                                                                                                                                       |
| Lint time               | 1.97 s (runs: 1.80, 1.60, 1.71, 3.40, 2.14, 2.51 s)                            | `pnpm lint`                                                                                                                                                            |
| JavaScript              | 184,748 B raw, 60,919 B gzipped                                                | `wc -c` and `gzip -c <file> \| wc -c` on `build/assets/index-*.js`, the only script                                                                                    |
| CSS                     | 2,733 B raw, 1,080 B gzipped                                                   | the same on `build/assets/index-*.css`, the only stylesheet                                                                                                            |
| Test suite              | 454 tests: 187 Node.js test runner, 267 Vitest (11 files)                      | `pnpm test`                                                                                                                                                            |
| Test suite time         | 7.23 s (runs: 9.79, 7.89, 7.07, 6.18, 7.10, 7.36 s)                            | the same command, nothing deleted between the runs (warm caches)                                                                                                       |
| Direct dependencies     | 5 dependencies, 22 development dependencies                                    | the keys of `package.json`                                                                                                                                             |
| `pnpm audit` advisories | none                                                                           | `pnpm audit --json`, `metadata.vulnerabilities`                                                                                                                        |
| CI duration             | 33 s, of which 29 s for the job that lints, checks the types, tests and builds | `gh run view`: run 39406687648 of the pull request of #5, from `createdAt` to `updatedAt`, and the times of its jobs                                                   |
| Lighthouse (mobile)     | performance 97, accessibility 90, best practices 100, SEO 90                   | `npx lighthouse@12.8.2` on `build/` served by `python3 -m http.server`, default mobile settings; the three runs gave the same scores                                   |

## Baseline of the npm eras

Measured on `master` at `8c6bd3d` on 2026-10-20, on an Apple M3 with 8 cores, macOS (Darwin 25.6.0), Node.js 24.22.0 and npm 12.2.0. Each timed command ran three times with `/usr/bin/time -p`; the table keeps the median.

| Figure                          | Value                                                         | How it was measured                                                                                                                    |
| ------------------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Install time                    | 5.73 s (runs: 5.94, 5.73, 5.54 s)                             | `npm ci` after deleting `node_modules`, with a warm npm cache                                                                          |
| Build time                      | 3.62 s (runs: 3.31, 3.62, 4.71 s)                             | `npm run build` after deleting `build/` and `node_modules/.cache`, so with a cold build cache                                          |
| JavaScript                      | 188,515 B raw, 61,179 B gzipped                               | `wc -c` and `gzip -c <file> \| wc -c` on `build/static/js/main.*.js`, the only script                                                  |
| CSS                             | 3,050 B raw, 1,186 B gzipped                                  | the same on `build/static/css/main.*.css`, the only stylesheet                                                                         |
| Test suite                      | 445 tests: 187 Node.js test runner, 258 Jest (8 suites)       | `CI=true npm test -- --watchAll=false`                                                                                                 |
| Test suite time                 | 3.21 s (runs: 3.92, 3.21, 2.88 s)                             | the same command, with the Jest cache warm                                                                                             |
| Direct dependencies             | 9 dependencies, 5 development dependencies                    | the keys of `package.json`                                                                                                             |
| `npm audit` vulnerable packages | 14 low, 47 moderate, 33 high, 5 critical (99)                 | `npm audit --json`, `metadata.vulnerabilities`                                                                                         |
| CI duration                     | 45 s                                                          | `gh run list`: run 39388860605 of the push of `8c6bd3d` to `master`, from `createdAt` to `updatedAt`                                   |
| Lighthouse (mobile)             | performance 100, accessibility 90, best practices 100, SEO 82 | `npx lighthouse@12.8.2 https://calculator.issoufi.fr` in headless Chrome, default mobile settings; the three runs gave the same scores |

The old eras were measured with the same commands, in a detached worktree of their last commit. Both still install and build with Node.js 24; npm skipped the install scripts of `uglifyjs-webpack-plugin` and `fsevents` in the 2018 tree, and its build still succeeded. Their sites are not deployed any more, so their Lighthouse scores are not measured.
