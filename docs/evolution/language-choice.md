# 2026: the choice of the language

A person chooses between French and English in « Réglages », whatever the language of their browser, and finds it again at the next visit. The Settings panel reads in both languages. To make room for the choice in the first script, the names of the CSS tokens that the particles read left it for the chunks of the effects. The public site hides the choice until the whole app is translated (#501).

The Before column is `f514837`, the base of the pull request; the After column is the same commit with the change. Both were measured on 2026-12-27 on the owner's PC, 16 threads, Ubuntu in WSL 2, Node.js 26.15.1 and pnpm 12.14.0.

| Figure                                        | Before                            | After                                        |
| --------------------------------------------- | --------------------------------- | -------------------------------------------- |
| Who decides the language of the page          | the browser                       | the person, or the browser before any choice |
| First page, JavaScript, raw / gzipped         | 300,829 B / 96,155 B (4 scripts)  | 300,526 B / 95,953 B (4 scripts)             |
| `pnpm check:budget`, for a budget of 96,391 B | 96,098 B, 293 B under it          | 95,899 B, 492 B under it                     |
| English texts, raw / gzipped                  | 1,701 B / 822 B                   | 1,571 B / 765 B                              |
| Settings panel, script, raw / gzipped         | 5,564 B / 2,373 B, French only    | 7,225 B / 2,987 B, both languages            |
| Settings panel, styles, raw / gzipped         | 3,399 B / 1,063 B                 | 3,405 B / 1,065 B                            |
| Every script of the build, raw / gzipped      | 32 scripts, 454,989 B / 156,860 B | 32 scripts, 457,616 B / 157,737 B            |
| Vitest tests                                  | 5,327 (317 files)                 | 5,409 (324 files)                            |
| End-to-end tests                              | 1,108 (35 files)                  | 1,132 (36 files)                             |

- The sizes come from `wc -c` and `gzip -c` on the files that `build/index.html` names, then on each `build/assets/*.js`, each file gzipped alone. `pnpm check:budget` compresses with the zlib of Node.js, a few bytes from `gzip -c`.
- The end-to-end tests are those that `playwright test --list --project=chromium` counts.

Decision: [0032. Let a person choose the language, and keep the choice in the browser](../decisions/0032-let-a-person-choose-the-language.md)
