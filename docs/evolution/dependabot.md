# 2026: Dependabot proposes the updates

Every update was found and made by hand (#33). `.github/dependabot.yml` now runs weekly updates of the npm packages, with the minor and patch updates grouped and each major apart, and of the GitHub Actions, all grouped, after a cooldown of 7 days that matches `minimumReleaseAge` (#39).

The Before column is `12e2cf7`, the base of the pull request, and the After column its merge `efbb2ba`, measured on 2026-11-01 as the [method of the eras](method.md) tells.

| Figure              | Before                                   | After                                                            |
| ------------------- | ---------------------------------------- | ---------------------------------------------------------------- |
| Dependency updates  | by hand                                  | weekly pull requests, 7 days after a release                     |
| Direct dependencies | 26 (4 + 22 development)                  | 26 (4 + 22 development)                                          |
| Tests               | 557: 187 Node.js test runner, 370 Vitest | 562: 192 Node.js test runner, 370 Vitest                         |
| CI duration         | 39 s (run 39570202171)                   | 45 s (run 39599068182 of the pull request, one run of each side) |

- 4 of the 5 new tests lint the titles of Dependabot, and the fifth checks that a Dependabot commit is ignored through its sign-off.
- The build is unchanged: 255,456 B raw and 81,288 B gzipped for the script, on both commits.
- Dependabot opened its first pull request on 2026-11-11, for the GitHub Actions, and its first npm ones on 2026-12-02, once it installed the Node.js of `.nvmrc` (see #79 and #94).

Decision: [0021. Propose dependency updates with Dependabot](../decisions/0021-add-dependabot.md)
