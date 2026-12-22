# 2026: ESLint 10 and @eslint-react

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
