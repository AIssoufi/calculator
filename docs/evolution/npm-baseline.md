# Baseline of the npm eras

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
