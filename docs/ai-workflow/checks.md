# Checks

A pull request is merged only when all of these pass:

| Check                                     | Who                                   | What it proves                                                                                                                                                                                                                                                                                                                                                 |
| ----------------------------------------- | ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [CI](../../.github/workflows/ci.yml)      | GitHub Actions                        | A clean install from the lockfile, the dependency audit, lint, the formatting check, the type check, every unit test, the build, the script budget of the first page (`pnpm check:budget`, 96,391 B gzipped at most), and the smoke, visual, security header and accessibility tests in Chromium pass; every commit and the title follow the commit convention |
| Worker Preview                            | Cloudflare                            | The app and its Worker build and run on the host, at their own URL                                                                                                                                                                                                                                                                                             |
| Browser check, for a change that can show | The ticket session, in a cmux browser | Each acceptance criterion works in the browser, at phone and desktop widths at least, nothing around it broke, and the console shows no error                                                                                                                                                                                                                  |
| Tests                                     | The ticket session                    | What the browser check showed is now tested, edge cases and bad values included, and a fixed bug has a test that fails without the fix                                                                                                                                                                                                                         |
| No blocking deviation                     | The designer or the owner             | No open deviation labelled `blocks-merge` waits for an answer: no choice that would lose or expose data, touch a secret or publish something hard to take back is merged before the designer or the owner answers it                                                                                                                                           |

The ticket session follows the coding conventions as it writes (documentation, tests of edge cases, named constants, English code) and keeps the README true. The pull request body records what was not tested.

Until 2026-12-07, a conventions reviewer and a visual tester, read-only sub-agents, checked each change, and the master read the pull request before merging it.

## Examples

- [#18](https://github.com/AIssoufi/calculator/pull/18) changes the layout, so it shows before and after screenshots at three widths and the measurements behind them. Its visual test found a 4 px overlap that `master` also had, which was fixed in the same pull request.
- [#23](https://github.com/AIssoufi/calculator/pull/23) changes no pixel, so its screenshots of both builds were compared and found byte-identical.
