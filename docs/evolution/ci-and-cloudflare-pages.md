# 2026: CI, Cloudflare Pages and a tested engine

The GitHub Pages demo was blank since the repository's rename, and nothing checked a change before its merge. A GitHub Actions workflow now installs, tests and builds every pull request (#13). The app is deployed by Cloudflare Pages at https://calculator.issoufi.fr, and the old URL redirects there (#14). The calculator logic moved into a pure, tested engine, `src/features/calculator/engine.js`, which fixed chained, zero and decimal input (#15), and the phone layout was fixed (#18). commitlint and husky now check every commit message (#19).

Last commit measured: `8c6bd3d` (2026-10-20), the [baseline of the npm eras](#baseline-of-the-npm-eras). The component clean-up of #21 followed, up to `6b36056`.

| Figure                                                             | Before                                               | After                                                                  |
| ------------------------------------------------------------------ | ---------------------------------------------------- | ---------------------------------------------------------------------- |
| Stack                                                              | `react-scripts` 5.0.1, React 18.2, Redux Toolkit 1.9 | unchanged, plus GitHub Actions, Cloudflare Pages, commitlint and husky |
| Install time (`npm ci`)                                            | 4.90 s                                               | 5.73 s                                                                 |
| Build time (`npm run build`)                                       | 4.56 s                                               | 3.62 s                                                                 |
| JavaScript, raw / gzipped                                          | 187,013 B / 60,650 B                                 | 188,515 B / 61,179 B                                                   |
| CSS, raw / gzipped                                                 | 2,417 B / 992 B                                      | 3,050 B / 1,186 B                                                      |
| Direct dependencies                                                | 10                                                   | 14 (9 + 5 development)                                                 |
| `npm audit` vulnerable packages (low / moderate / high / critical) | 14 / 48 / 34 / 6 (102)                               | 14 / 47 / 33 / 5 (99)                                                  |
| Tests                                                              | 0                                                    | 445                                                                    |
| CI duration                                                        | no CI                                                | 45 s                                                                   |
| Lighthouse (mobile)                                                | not measured                                         | 100 / 90 / 100 / 82                                                    |

Decisions:

- [0005. Check every pull request with GitHub Actions](decisions/0005-run-ci-with-github-actions.md)
- [0006. Deploy to Cloudflare Pages at calculator.issoufi.fr](decisions/0006-deploy-to-cloudflare-pages.md), which supersedes 0003
- [0007. Lint commit messages with commitlint and husky](decisions/0007-lint-commit-messages-with-commitlint.md)
