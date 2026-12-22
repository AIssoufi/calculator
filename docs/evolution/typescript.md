# 2026: TypeScript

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

Decision: [0011. Write the app in TypeScript, in strict mode](../decisions/0011-move-to-typescript.md)
