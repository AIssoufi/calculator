# 2026: the Live check

The CI proves a commit, not the site that visitors reach (#62). A scheduled workflow now reads `calculator.issoufi.fr` with `curl` and `jq`: the status and title of the page, its Content-Security-Policy, its hashed assets, the manifest and a 404 (#64). GitHub delays and drops scheduled runs, so the check is periodic, not continuous (#83). A failed deployment left the site serving its previous build, and 17 runs up to 2026-11-01 stayed green after `4475253`, so a second step now reads the `Cloudflare Pages` check run of the head of `master` (#99).

The Before column is `9cc91a8`, the base of the pull request of #64, and the After column its merge `0fd766e`, measured on 2026-11-01 as the [method of the eras](method.md) tells.

| Figure              | Before                                   | After                                                            |
| ------------------- | ---------------------------------------- | ---------------------------------------------------------------- |
| Check of production | none                                     | a cron at minute 17 of each hour                                 |
| Direct dependencies | 27 (4 + 23 development)                  | 27 (4 + 23 development)                                          |
| Tests               | 563: 192 Node.js test runner, 371 Vitest | 592: 221 Node.js test runner, 371 Vitest                         |
| CI duration         | 44 s (run 40078052229)                   | 45 s (run 40135862436 of the pull request, one run of each side) |

- The 29 new tests run the script against a fake site.
- The deployment step (#99) goes from 661 tests at `16959ce`, its Before, to 694 at `03eb52c`, its merge: 33 more for the Node.js test runner, 277 in all. Its pull request ran in 52 s (run 41235282111), against 58 s for `16959ce` (run 41293535800).
- A scheduled run took 7 to 11 s over the last 15 runs before that step.

Decision: [0023. Check the production site from a scheduled workflow](../decisions/0023-add-live-check.md)
