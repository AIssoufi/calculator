# 2026: a service worker opens the app offline

The manifest made the calculator installable, but without a network the installed app showed the offline page of the browser. The build now writes a service worker, `sw.js`, from a Vite plugin of the repository: it caches the files that the app loads, serves the page from the network first so that each deployment shows on the next visit, and answers from its cache without a network. The app registers it through a Trusted Types policy, which the Content-Security-Policy requires; no dependency was added (#68).

The Before column is `6fcf8db`, the base of the pull request, measured on 2026-12-08 in a detached worktree, in alternation with the After column, the same commit with the change, on the same machine, with the method of the [introduction](#evolution).

| Figure                                           | Before                                                         | After                                                             |
| ------------------------------------------------ | -------------------------------------------------------------- | ----------------------------------------------------------------- |
| Stack                                            | no service worker                                              | a service worker written by the build (`scripts/service-worker/`) |
| Reload without a network after a first visit     | fails with `net::ERR_INTERNET_DISCONNECTED`                    | loads from the cache of the worker and computes `2+3*4=` to 20    |
| Build time                                       | 0.28 s (0.87, 0.28, 0.28)                                      | 0.29 s (0.39, 0.29, 0.28)                                         |
| JavaScript, raw / gzipped                        | 257,769 B / 81,545 B (`index-Cun39bd4.js`)                     | 258,379 B / 81,816 B (`index-BzE2UAgl.js`)                        |
| CSS, raw / gzipped                               | 22,896 B / 5,083 B                                             | the same file                                                     |
| Service worker, raw / gzipped                    | none                                                           | 3,490 B / 1,371 B (`sw.js`)                                       |
| Files cached by the worker, raw / gzipped        | none                                                           | 28 files, 601,628 B / 318,095 B                                   |
| Received by the worker on the first visit        | none                                                           | 217,898 B from `vite preview`, which compresses with gzip         |
| Lighthouse 12.8.2 (mobile), local `vite preview` | performance 97, accessibility 100, best practices 100, SEO 100 | the same scores                                                   |
| Direct dependencies                              | 30 (4 + 26 development)                                        | the same 30                                                       |
| Tests                                            | 2,771: 614 Node.js test runner, 2,157 Vitest                   | 2,834: 666 Node.js test runner, 2,168 Vitest                      |
| End-to-end tests                                 | 389 Playwright tests in Chromium (18 files)                    | 394 (19 files)                                                    |
| CI duration                                      | see the pull request of #68                                    | see the pull request of #68                                       |

- Lighthouse 12 has no PWA category, which Lighthouse 11 had: the offline reload replaces its audit. The three runs of each column gave the same scores, on `vite preview`; the production site, measured in the [current state](#current-state), scores 100 in performance.
- The reload without a network and the bytes received by the worker were measured with Playwright 1.64 and its Chromium: a first visit, a wait for the worker to control the page, then the context set offline and the page reloaded. The worker revalidates the files that the page already loaded by their `ETag`, and downloads the others, mostly the PNG icons (151,318 B).
- The script grew by 610 B raw: the registration of the worker and its Trusted Types policy.

Decision: [0026. Open the app offline with a hand-written service worker](decisions/0026-open-the-app-offline-with-a-service-worker.md)
