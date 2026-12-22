# 2026: Prettier formats every file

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
