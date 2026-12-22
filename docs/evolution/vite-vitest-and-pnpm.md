# 2026: Vite, Vitest, pnpm and ESLint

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

- [0008. Build the app with Vite](../decisions/0008-move-to-vite.md), which supersedes 0001
- [0009. Run the tests with Vitest](../decisions/0009-move-to-vitest.md)
- [0010. Install the dependencies with pnpm](../decisions/0010-move-to-pnpm.md)
