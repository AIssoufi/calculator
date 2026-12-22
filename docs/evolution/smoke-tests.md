# 2026: smoke tests of the production build in Chromium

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
