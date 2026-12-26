# 2026: the calculator in English

The page opens in English for a browser in any language other than French, with its texts and its numbers, `1,250.5`. The first script keeps the French texts only, and the English ones load on demand. To make room for the code that chooses between them, the settings of the particle engine left the first script. The public site stays in French until the whole app is translated (#501).

The Before column is `0f12677`, the base of the pull request; the After column is the same commit with the change. Both were measured on 2026-12-26 on the owner's PC, 16 threads, Ubuntu in WSL 2, Node.js 26.15.1 and pnpm 12.14.0. The After column was measured before the last fix of the pull request, which keeps the technical address of the live site in French and moves the first script by a few bytes.

| Figure                                               | Before                            | After                                                              |
| ---------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------ |
| Languages of the calculator page                     | French                            | French, and English outside the public site                        |
| First page, JavaScript, raw / gzipped                | 301,642 B / 96,355 B (3 scripts)  | 301,180 B / 96,274 B (4 scripts)                                   |
| `pnpm check:budget`, for a budget of 96,391 B        | 96,346 B, 45 B under it           | 96,232 B, 159 B under it                                           |
| English texts, raw / gzipped                         | none                              | 1,706 B / 827 B (`english-*.js`), loaded by a page in English only |
| Every script of the build, raw / gzipped             | 28 scripts, 446,474 B / 153,325 B | 32 scripts, 450,814 B / 155,557 B                                  |
| First contentful paint on a slow 4G network, French  | 904 ms (892 to 908)               | 912 ms (900 to 916)                                                |
| First contentful paint on a slow 4G network, English | the page was in French            | 1,064 ms (1,052 to 1,068)                                          |
| Vitest tests                                         | 5,118 (304 files)                 | 5,206 (311 files)                                                  |
| End-to-end tests                                     | 1,015 (32 files)                  | 1,032 (33 files)                                                   |

- The sizes come from `wc -c` and `gzip -c` on the files that `build/index.html` names, then on each `build/assets/*.js`, each file gzipped alone. `pnpm check:budget` compresses with the zlib of Node.js, a few bytes from `gzip -c`.
- The paint is the median of nine runs, with the lowest and the highest, taken in alternation with Playwright 1.64 and its Chromium at 390 × 844, without a service worker, on 150 ms of latency and 1.6 Mbit/s down, from a local server that compresses with gzip. The page in English waits for one more request before it renders, about 150 ms.

Decision: [0031. Open the page in the language of the browser, with the English texts loaded on demand](../decisions/0031-open-the-page-in-the-language-of-the-browser.md)
