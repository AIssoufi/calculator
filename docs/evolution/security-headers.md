# 2026: security headers

The site sent no Content-Security-Policy, no HSTS and no frame protection (#46). `public/_headers` now sends them on every response, the 404 page included, and a Playwright spec reads that file from the build, then serves both pages under its headers in Chromium, where a violation fails the test (#51).

The Before column is `d215782`, the base of the pull request, and the After column its merge `83ac239`, measured on 2026-11-01 as the [method of the eras](method.md) tells.

| Figure              | Before                       | After                                                            |
| ------------------- | ---------------------------- | ---------------------------------------------------------------- |
| Security headers    | none                         | Content-Security-Policy, HSTS, Permissions-Policy                |
| Direct dependencies | 27 (4 + 23 development)      | 27 (4 + 23 development)                                          |
| Tests               | 562, and 12 Playwright tests | the same 562, and 16 Playwright tests                            |
| End-to-end time     | 3.3 s (3.5, 3.3, 2.8)        | 3.2 s (3.2, 3.6, 3.1)                                            |
| CI duration         | 48 s (run 39921086371)       | 45 s (run 39927250956 of the pull request, one run of each side) |

- The end-to-end time is `pnpm exec playwright test --workers=1`, wall clock. It overlaps from one column to the other.
- The script is unchanged: 255,456 B raw and 81,288 B gzipped, on both commits.

Decision: [0022. Send the security headers from `public/_headers`](../decisions/0022-add-security-headers.md)
