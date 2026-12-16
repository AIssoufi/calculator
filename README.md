<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/logo-dark.svg">
    <img src="docs/readme/logo-light.svg" alt="Calculatrice" width="320">
  </picture>
</p>

<p align="center">
  <img src="docs/readme/banner.png" alt="Calculatrice: the calculator on a laptop and a phone, during a session shared by three people" width="100%">
</p>

<h3 align="center">A pocket calculator rebuilt as a neon instrument: particles on every key, live sessions for four people, one engine in the browser and at the edge.</h3>

<p align="center">
  <a href="https://calculator.issoufi.fr"><b>Try it live</b></a>
  &nbsp;·&nbsp; <a href="#what-this-project-shows">What it shows</a>
  &nbsp;·&nbsp; <a href="#features">Features</a>
  &nbsp;·&nbsp; <a href="#architecture">Architecture</a>
  &nbsp;·&nbsp; <a href="#engineering">Engineering</a>
  &nbsp;·&nbsp; <a href="#getting-started">Getting started</a>
</p>

<p align="center">
  <a href="https://github.com/AIssoufi/calculator/actions/workflows/ci.yml"><img src="https://github.com/AIssoufi/calculator/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/AIssoufi/calculator/actions/workflows/live-check.yml"><img src="https://github.com/AIssoufi/calculator/actions/workflows/live-check.yml/badge.svg" alt="Live check"></a>
  <br>
  <img src="https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white&labelColor=0b0d1a" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white&labelColor=0b0d1a" alt="TypeScript strict">
  <img src="https://img.shields.io/badge/Redux_Toolkit-2-764abc?logo=redux&logoColor=white&labelColor=0b0d1a" alt="Redux Toolkit 2">
  <img src="https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white&labelColor=0b0d1a" alt="Vite 8">
  <img src="https://img.shields.io/badge/Cloudflare-Workers_·_Durable_Objects_·_D1-f38020?logo=cloudflare&logoColor=white&labelColor=0b0d1a" alt="Cloudflare Workers, Durable Objects, D1">
  <img src="https://img.shields.io/badge/Tested_with-Vitest_·_Playwright_·_axe-2ef2ff?labelColor=0b0d1a" alt="Vitest, Playwright, axe">
</p>

<p align="center">
  <img src="docs/readme/numbers.png" alt="At a glance: 6,200+ automated tests, Lighthouse 100 in all four categories on mobile, 0 known vulnerability, 27 architecture decision records, one codebase since 2018, 4 people live on one calculator" width="100%">
</p>

## What this project shows

A calculator is a small product, so every part of it can be done properly. This repository is where I show how I build a front-end product from end to end.

|                            |                                                                                                                                                                                                          |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Product and UX design**  | A design system with tokens and component rules, 28 mockups covering every state (loading, offline, errors, sessions), particle effects tuned per key, a phone layout of its own.                        |
| **Front-end engineering**  | React 19 and TypeScript in strict mode, a framework-free engine, side effects isolated in Redux listeners, a canvas particle system running outside React at 60 fps, a performance budget on the script. |
| **Real-time and back-end** | Live sessions over WebSocket on Cloudflare Durable Objects, accounts with Better Auth and D1, a history that syncs entry by entry and keeps working offline.                                             |
| **Quality**                | 6,200+ tests, end-to-end tests with accessibility checks (axe) and visual comparisons on every pull request, Lighthouse 100 on mobile, a strict Content-Security-Policy.                                 |
| **Method**                 | One architecture decision record per choice, eight years of the same codebase with each era measured, and a workflow where AI agents write the code under human direction.                               |

## Features

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/feature-particles.gif" alt="1,250 × 12 % = typed on the calculator: each digit throws sparks, × lights up in magenta, and = sweeps the screen and bursts into particles">
      <h3>Every key has its effect</h3>
      Digits throw cyan sparks, operators a magenta ring, <code>=</code> sweeps the screen and bursts into a hundred particles. All of it is drawn on one canvas, outside React, and turns off when the system asks for reduced motion.
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/feature-live-session.png" alt="A session shared by three people: the cursor of Sarah rests on the ÷ key, and the history of the session names who calculated what">
      <h3>Calculate together, live</h3>
      Share a link and up to four people use the same calculator, each with a color for their cursor, keys and particles. The server applies every key with the same engine as the browser, so every screen shows the same number.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/feature-history.png" alt="The calculator and its history panel, with a note and a pinned calculation">
      <h3>A history that remembers why</h3>
      Every result lands in the history with its expression. Add a note, pin it, search it, reuse it as the next number. Deleting can be undone for five seconds.
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/feature-share.png" alt="The share dialog with its image card">
      <h3>Share a calculation</h3>
      As a link, as text or as an image card. The calculation and its note travel inside the link: nothing is stored on a server. In a chat, the preview of the link titles it with its calculation.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/feature-account.png" alt="Sign-in with Google or GitHub">
      <h3>Your history on every device</h3>
      Sign in with Google or GitHub, no password. The calculations already on the device can be imported on the first sign-in.
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/feature-offline.png" alt="A shared session that lost its connection: a banner counts down to the next attempt, and the calculator stays usable">
      <h3>Never waits for the network</h3>
      The calculator keeps working offline. Changes wait in a queue and sync when the network returns; a dropped session reconnects with the same color and role.
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/readme/feature-mobile.png" alt="The calculator, the history and a shared session on a phone" width="100%">
</p>

**Made for phones**, with the history as a sheet and the keys of the other participants lighting up under your thumbs. **Usable without a mouse**: every key is a real button, the keyboard works from anywhere on the page, and screen readers announce each result.

## Architecture

<p align="center">
  <img src="docs/readme/architecture.png" alt="Architecture: the browser runs the React app, the calculator engine, the particles and the local history; one Cloudflare Worker serves the static assets, runs each live session in a Durable Object with the same engine, and exposes an API backed by D1" width="100%">
</p>

| Choice                                                                                                                                                | Why                                                                                                                           |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| [One pure engine, run in the browser and on the server](docs/decisions/0016-run-each-shared-session-in-a-durable-object.md)                           | Each key is a function from one state to the next: every participant gets the same result, and the engine is tested once      |
| [One Durable Object per session, holding the only state](docs/decisions/0016-run-each-shared-session-in-a-durable-object.md)                          | Keys from four people are applied in one order; nothing to merge                                                              |
| [One Cloudflare Worker for the site, the API and the sessions](docs/decisions/0015-host-the-app-and-its-server-on-one-cloudflare-worker.md)           | One deployment, one origin for cookies and WebSocket, a preview with isolated sessions for each pull request                  |
| [Better Auth and D1, social sign-in first](docs/decisions/0017-accounts-with-better-auth-and-d1.md)                                                   | No password to store, no third-party auth vendor                                                                              |
| [History synced entry by entry, last write wins](docs/decisions/0018-sync-the-history-entry-by-entry.md)                                              | Works offline with a simple queue; no merge library for small entries                                                         |
| [Features in folders, side effects in Redux listeners, self-hosted fonts](docs/decisions/0019-organize-the-app-by-feature-and-self-host-the-fonts.md) | A remote key plays the same effects as a local one, the solo calculator loads no session code, and no request leaves the site |
| [A service worker written by the build](docs/decisions/0026-open-the-app-offline-with-a-service-worker.md)                                            | Opens offline after one visit, shows each deployment on the next one, with no dependency and under the Trusted Types policy   |
| [Slices without Immer, a script budget checked by the CI](docs/decisions/0027-write-the-slices-without-immer.md)                                      | The first page stays under 96,391 bytes gzipped: Immer alone weighed 3.7 kB of it                                             |

<details>
<summary>A key pressed by another participant, from their finger to your screen</summary>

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

</details>

## Engineering

### Quality on every pull request

| Check                                    | What it guards                                                                                           |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| TypeScript strict, ESLint, Prettier      | Types and conventions, on the app and on the end-to-end tests                                            |
| Unit tests (Vitest, Node.js test runner) | The engine, the formats, the store, the components                                                       |
| End-to-end tests (Playwright)            | Each screen against its mockup capture, the share links, the keyboard, the layouts from 320px to desktop |
| Accessibility (axe)                      | Every screen, every state, on every pull request                                                         |
| Design tokens check                      | No hand-written value outside the design system                                                          |
| Live check                               | The production site, its headers and its Content-Security-Policy, a few times a day                      |
| Dependabot check                         | The weekly updates of Dependabot: a failed run opens an issue, checked every day                         |

### Design system

<p align="center">
  <img src="docs/readme/design-system.png" alt="The design system: neon colors, type specimen, keys and chips built from the tokens" width="100%">
</p>

Colors, type, spacing, glows, motion and the number of particles of each effect are tokens; every component has its guidelines. See [`docs/design/refonte-neon/design-system/`](docs/design/refonte-neon/design-system/README.md).

### Eight years of one codebase

<p align="center">
  <img src="docs/readme/evolution.png" alt="Evolution from 2018 to 2026: Create React App, React 18 and Redux Toolkit, tested engine and modern tooling, edge back-end, neon redesign; tests from 0 to 6,200+, vulnerable packages from 304 to 0, Lighthouse 100 in all four categories" width="100%">
</p>

The calculator started in 2018 as a Create React App. Each migration since then has its decision record and its before and after figures: install and build times, bundle size, tests, vulnerabilities, Lighthouse. See [Evolution](docs/evolution.md).

### Built by AI agents, steered by a human

<p align="center">
  <img src="docs/readme/workflow.png" alt="Workflow: the owner directs a master session, which starts one session per ticket in its own worktree; each session checks its change in a browser, passes the CI gate and merges its pull request, and a designer agent answers the deviations the sessions note" width="100%">
</p>

Most issues and pull requests are written by Claude Code sessions. A master session starts one session per ticket, which works in its own Git worktree, checks its change in a browser, writes the tests and merges its pull request once the CI is green, and a designer agent answers every gap the code finds between the mockups and reality. I set the direction, decide, and keep the last word. See [AI workflow](docs/ai-workflow/overview.md).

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

## Getting started

```bash
pnpm install    # dependencies and git hooks (Node.js 26, pnpm 12, both pinned)
pnpm start      # the app and its Worker on http://localhost:5173/
pnpm vitest related --run <changed files>                  # the unit tests of a change
pnpm exec playwright test <spec files> --project=chromium  # its end-to-end tests in Chromium
pnpm build      # production build
```

Locally, check what a change touches: there, Vitest runs 2 workers at most, Playwright 1, and a spec starts the preview server alone. The CI runs everything on each pull request, as parallel jobs: the audit, lint, formatting, types, build and script budget, every unit test, and the end-to-end tests in three shards. See [Development](docs/development.md#tests).

## Documentation

| Page                                        | What it covers                                                                        |
| ------------------------------------------- | ------------------------------------------------------------------------------------- |
| [Features](docs/features.md)                | How the particles, the history, the shared calculations and the settings work         |
| [How it computes](docs/engine.md)           | The rules of the engine, the keyboard and the screen readers                          |
| [Development](docs/development.md)          | Tests, linting, formatting, commit messages, dependency updates, the README images    |
| [Deployment](docs/deployment.md)            | The Worker, its previews, the security headers, the live check and the uptime monitor |
| [Decisions](docs/decisions/)                | One record per technical decision                                                     |
| [Evolution](docs/evolution.md)              | How the stack changed since 2018, with its figures                                    |
| [AI workflow](docs/ai-workflow/overview.md) | How the agents work on this repository                                                |

## Author

A project by **ADAM Issoufi**, senior React developer. More of my work on [issoufi.fr](https://issoufi.fr) and [GitHub](https://github.com/AIssoufi).
