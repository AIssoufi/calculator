<p align="center">
  <img src="docs/readme/banner.png" alt="Calculatrice: the calculator on a laptop and a phone, during a session shared by two people" width="100%">
</p>

<p align="center">
  <a href="https://calculator.issoufi.fr"><b>Open the calculator</b></a>
  &nbsp;·&nbsp; <a href="#features">Features</a>
  &nbsp;·&nbsp; <a href="#architecture">Architecture</a>
  &nbsp;·&nbsp; <a href="#getting-started">Getting started</a>
</p>

<p align="center">
  <a href="https://github.com/AIssoufi/calculator/actions/workflows/ci.yml"><img src="https://github.com/AIssoufi/calculator/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/AIssoufi/calculator/actions/workflows/live-check.yml"><img src="https://github.com/AIssoufi/calculator/actions/workflows/live-check.yml/badge.svg" alt="Live check"></a>
  <img src="https://img.shields.io/badge/TypeScript-strict-3178c6" alt="TypeScript strict">
  <img src="https://img.shields.io/badge/React-19-61dafb" alt="React 19">
  <img src="https://img.shields.io/badge/Cloudflare-Workers-f38020" alt="Cloudflare Workers">
</p>

# Calculatrice

A pocket calculator rebuilt as a neon instrument. Every key throws sparks, a result clears like a full line in a puzzle game, and a calculation can be shared by link, kept in a synced history, or computed by several people at once, each seeing the others' cursors.

The interface is in French. The engine computes like a real pocket calculator, from left to right, and the very same engine runs in the browser and on the server.

## Features

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/feature-particles.png" alt="The eight particle effects">
      <h3>Every key has its effect</h3>
      Digits throw cyan sparks, operators a magenta ring, <code>=</code> sweeps the screen and bursts into a hundred particles. A drifting field of dust answers every press. All of it is drawn on one canvas, outside React, and turns off when the system asks for reduced motion.
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/feature-live-session.png" alt="A session shared by two people, with the cursor of the other person">
      <h3>Calculate together, live</h3>
      Share a link and up to four people use the same calculator. Each one has a color: their cursor, their keys and their particles. The server applies every key with the same engine as the browser, so every screen always shows the same number.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/feature-history.png" alt="The calculator and its history panel">
      <h3>A history that remembers why</h3>
      Every result lands in the history with its expression. Add a note, pin it, search it, reuse it as the next number. Clearing the history can be undone for five seconds.
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/feature-share.png" alt="The share dialog with its image card">
      <h3>Share a calculation</h3>
      As a link, as text or as an image card. The calculation and its note travel inside the link: nothing is stored on a server.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/feature-account.png" alt="Sign-in with Google or GitHub">
      <h3>Your history on every device</h3>
      Sign in with Google or GitHub, no password. The calculations already on the device can be imported on the first sign-in.
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/feature-offline.png" alt="A shared session reconnecting after a lost connection">
      <h3>Never waits for the network</h3>
      The calculator keeps working when the network drops. Changes wait in a queue and sync when the network returns; a dropped session reconnects with the same color and role.
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/readme/feature-mobile.png" alt="The calculator, the history and a shared session on a phone" width="100%">
</p>

**Made for phones**, with the history as a sheet and the keys of the other participants lighting up under your thumbs. **Usable without a mouse**: every key is a real button, the whole keyboard works from anywhere on the page, and screen readers announce each result. Accessibility is tested on every pull request (see [Development](docs/development.md)).

## Architecture

```mermaid
flowchart TB
  subgraph browser["Browser"]
    direction LR
    ui["React app<br/>Redux Toolkit"] --> engine["Calculator engine<br/>pure TypeScript"]
    ui --> local[("Local history<br/>on the device")]
  end
  subgraph worker["One Cloudflare Worker"]
    direction LR
    assets["Static assets"]
    session["Session · Durable Object<br/>runs the same engine"]
    api["/api<br/>Better Auth, sync"] --> d1[("D1<br/>accounts, history")]
  end
  browser -- "HTTPS" --> assets
  browser <-- "WebSocket" --> session
  browser -- "HTTPS" --> api
```

A key pressed by another participant, from their finger to your screen:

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

The choices behind it, each recorded in [`docs/decisions/`](docs/decisions/):

| Choice                                                                                                   | Why                                                                                                     |
| -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| [One pure engine, run in the browser and on the server](docs/decisions/0016-run-each-shared-session-in-a-durable-object.md) | Each key is a function from one state to the next, so every participant gets the same result, and the engine is tested once |
| [One Durable Object per session, holding the only state](docs/decisions/0016-run-each-shared-session-in-a-durable-object.md) | Keys from four people are applied in one order; nothing to merge                                         |
| [One Cloudflare Worker for the site, the API and the sessions](docs/decisions/0015-host-the-app-and-its-server-on-one-cloudflare-worker.md) | One deployment, one origin for the cookies and the WebSocket, a preview with isolated sessions for each pull request |
| [Better Auth and D1, social sign-in first](docs/decisions/0017-accounts-with-better-auth-and-d1.md)        | No password to store, no third-party auth vendor                                                         |
| [History synced entry by entry, last write wins](docs/decisions/0018-sync-the-history-entry-by-entry.md)   | Keeps working when the network drops, with a simple queue; no merge library for small entries                                    |
| [Features in folders, side effects from Redux listeners, self-hosted fonts](docs/decisions/0019-organize-the-app-by-feature-and-self-host-the-fonts.md) | A remote key plays the same effects as a local one, the solo calculator loads no session code, and the strict Content-Security-Policy stays: no request leaves the site |

## Design system

The look comes from one design system: colors, type, spacing, glows, motion and the number of particles of each effect are tokens, and every component has its guidelines. See [`docs/design/refonte-neon/design-system/`](docs/design/refonte-neon/design-system/README.md).

## Tech stack

| Layer      | Tools                                                                     |
| ---------- | ------------------------------------------------------------------------- |
| Interface  | React 19, TypeScript in strict mode, CSS variables from the design tokens |
| State      | Redux Toolkit and its listener middleware                                 |
| Build      | Vite, with the Cloudflare plugin for the Worker                           |
| Server     | Cloudflare Workers, Durable Objects with WebSocket hibernation, D1        |
| Accounts   | Better Auth, Drizzle                                                      |
| Tests      | Vitest, Testing Library, Playwright, axe                                  |
| Quality    | ESLint, Prettier, commitlint and husky, Dependabot                        |
| Delivery   | GitHub Actions, Workers Builds with a preview per pull request            |

## Built by AI agents, steered by a human

Most issues and pull requests of this repository are written by Claude Code agents: a master agent keeps the board and merges, one worker agent per ticket works in its own worktree, and read-only sub-agents audit, review and test in a browser. The owner sets the direction and keeps the last word. See [`docs/ai-workflow/`](docs/ai-workflow/overview.md).

## Getting started

The project uses Node.js 26, pinned in `.nvmrc`, and pnpm 12.14.0, pinned by the `packageManager` field of `package.json`.

```bash
pnpm install    # dependencies and git hooks
pnpm start      # the app and its Worker on http://localhost:5173/
pnpm test       # unit tests
pnpm test:e2e   # end-to-end tests in Chromium
pnpm build      # production build
```

## Documentation

| Page                                           | What it covers                                                     |
| ---------------------------------------------- | ------------------------------------------------------------------ |
| [How it computes](docs/engine.md)              | The rules of the engine, the keyboard and the screen readers       |
| [Development](docs/development.md)             | Tests, linting, formatting, commit messages, dependency updates    |
| [Deployment](docs/deployment.md)               | The Worker, its previews, the security headers and the live check  |
| [Decisions](docs/decisions/)                   | One record per technical decision                                  |
| [Evolution](docs/evolution.md)                 | How the stack changed since 2018, with its figures                 |
| [AI workflow](docs/ai-workflow/overview.md)    | How the agents work on this repository                             |
