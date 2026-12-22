# 2026: accessibility tests with axe

An accessibility problem only showed in a manual audit (#86). `@axe-core/playwright` 4.14 now checks the calculator and the 404 page of the production build in Chromium, at a phone and a laptop width, with no rule excluded (#87).

The Before column is `c934b74`, the base of the pull request, and the After column its merge `4475253`, measured on 2026-11-01 as the [method of the eras](method.md) tells.

| Figure              | Before                       | After                                                            |
| ------------------- | ---------------------------- | ---------------------------------------------------------------- |
| Install time        | 0.5 s (0.6, 0.5, 0.5)        | 0.5 s (0.5, 0.5, 0.5)                                            |
| Direct dependencies | 29 (4 + 25 development)      | 30 (4 + 26 development)                                          |
| Tests               | 661, and 17 Playwright tests | the same 661, and 21 Playwright tests                            |
| End-to-end time     | 3.1 s (3.4, 3.1, 3.1)        | 4.9 s (5.2, 4.9, 4.3)                                            |
| CI duration         | 116 s (run 40710482613)      | 53 s (run 40711144742 of the pull request, one run of each side) |

- The end-to-end time is `pnpm exec playwright test --workers=1`, wall clock: the 4 axe tests add 1.8 s.
- The build is unchanged: 255,645 B raw and 81,308 B gzipped for the script, on both commits.

Decision: [0025. Test the accessibility of the build with axe](../decisions/0025-test-accessibility-with-axe.md)
