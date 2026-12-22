# 2026: the pre-commit hook

A forgotten `pnpm format` failed the CI after the push (#74). A husky hook now formats the staged files through the API of Prettier, the staged and the disk versions apart, so a partly staged file keeps its unstaged lines out of the commit (#77).

The Before column is `fb4b080`, the base of the pull request, and the After column its merge `13aa28a`, measured on 2026-11-01 as the [method of the eras](method.md) tells.

| Figure                  | Before                                   | After                                                            |
| ----------------------- | ---------------------------------------- | ---------------------------------------------------------------- |
| Formatting of a commit  | by hand, then `pnpm format:check` in CI  | the hook, and the same check in CI                               |
| Hook on one staged file | no hook                                  | 0.10 s (0.11, 0.10, 0.10)                                        |
| Direct dependencies     | 29 (4 + 25 development)                  | 29 (4 + 25 development)                                          |
| Tests                   | 636: 221 Node.js test runner, 415 Vitest | 659: 244 Node.js test runner, 415 Vitest                         |
| CI duration             | 48 s (run 40701794456)                   | 39 s (run 40703456527 of the pull request, one run of each side) |

- The hook was timed at `4475253`, with `node scripts/commits/pre-commit.mjs`.
- The script and its specs are 563 added lines, and no dependency.

Decision: [0024. Format the staged files before a commit](../decisions/0024-format-staged-files-before-a-commit.md)
