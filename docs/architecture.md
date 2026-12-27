# Architecture

## Choices

| Choice                                                                                                                                           | Why                                                                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| [One pure engine, run in the browser and on the server](decisions/0016-run-each-shared-session-in-a-durable-object.md)                           | Each key is a function from one state to the next: every participant gets the same result, and the engine is tested once      |
| [One Durable Object per session, holding the only state](decisions/0016-run-each-shared-session-in-a-durable-object.md)                          | Keys from four people are applied in one order; nothing to merge                                                              |
| [One Cloudflare Worker for the site, the API and the sessions](decisions/0015-host-the-app-and-its-server-on-one-cloudflare-worker.md)           | One deployment, one origin for cookies and WebSocket, a preview with isolated sessions for each pull request                  |
| [Better Auth and D1, social sign-in first](decisions/0017-accounts-with-better-auth-and-d1.md)                                                   | No password to store, no third-party auth vendor                                                                              |
| [History synced entry by entry, last write wins](decisions/0018-sync-the-history-entry-by-entry.md)                                              | Works offline with a simple queue; no merge library for small entries                                                         |
| [Features in folders, side effects in Redux listeners, self-hosted fonts](decisions/0019-organize-the-app-by-feature-and-self-host-the-fonts.md) | A remote key plays the same effects as a local one, the solo calculator loads no session code, and no request leaves the site |
| [A service worker written by the build](decisions/0026-open-the-app-offline-with-a-service-worker.md)                                            | Opens offline after one visit, shows each deployment on the next one, with no dependency and under the Trusted Types policy   |
| [Slices without Immer, a script budget checked by the CI](decisions/0027-write-the-slices-without-immer.md)                                      | The first page stays under 96,391 bytes gzipped: Immer alone weighed 3.7 kB of it                                             |
| [The language of the browser, with English loaded on demand](decisions/0031-open-the-page-in-the-language-of-the-browser.md)                     | A page in French downloads no English text, and no translation library weighs on the first script                             |
| [The choice of the language, kept in the browser](decisions/0032-let-a-person-choose-the-language.md)                                            | It changes in the middle of a calculation without losing it, and needs no account and no cookie                               |

## A key pressed by another participant, from their finger to your screen

```mermaid
sequenceDiagram
  participant S as Sarah's browser
  participant DO as Session (Durable Object)
  participant A as Adam's browser
  S->>S: lights the × key, plays its particles
  S->>DO: key ×
  DO->>DO: engine(state, ×)
  DO-->>S: new state
  DO-->>A: new state, pressed by Sarah
  A->>A: lights × in Sarah's color, plays her particles
```

## Tech stack

| Layer     | Tools                                                                        |
| --------- | ---------------------------------------------------------------------------- |
| Interface | React 19, TypeScript strict, CSS variables from the design tokens, Canvas 2D |
| State     | Redux Toolkit and its listener middleware                                    |
| Server    | Cloudflare Workers, Durable Objects with WebSocket hibernation, D1           |
| Accounts  | Better Auth on D1, Google and GitHub sign-in                                 |
| Build     | Vite, with the Cloudflare plugin for the Worker; pnpm, Node.js 26            |
| Tests     | Vitest, Testing Library, Playwright, axe                                     |
| Quality   | ESLint, Prettier, commitlint and husky, Dependabot                           |
| Delivery  | GitHub Actions, Workers Builds with a preview per pull request               |
