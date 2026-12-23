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
  <img src="docs/readme/numbers.png" alt="At a glance: 6,200+ automated tests, Lighthouse 100 in all four categories on mobile, 0 known vulnerability, 25+ architecture decision records, one codebase since 2018, 4 people live on one calculator" width="100%">
</p>

## What this project shows

A calculator is a small product, so every part of it can be done properly. This repository is where I show how I build a front-end product from end to end.

|                            |                                                                                                                                                                                                          |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Product and UX design**  | A design system with tokens and component rules, mockups covering every state (loading, offline, errors, sessions), particle effects tuned per key, a phone layout of its own.                           |
| **Front-end engineering**  | React 19 and TypeScript in strict mode, a framework-free engine, side effects isolated in Redux listeners, a canvas particle system outside React, built for 60 fps, a performance budget on the script. |
| **Real-time and back-end** | Live sessions over WebSocket on Cloudflare Durable Objects, accounts with Better Auth and D1, a history that syncs entry by entry and keeps working offline.                                             |
| **Quality**                | 6,200+ tests, end-to-end tests with accessibility checks (axe) and visual comparisons on every pull request, Lighthouse 100 on mobile, a strict Content-Security-Policy.                                 |
| **Method**                 | One architecture decision record per choice, eight years of the same codebase with each era measured, and a workflow where AI agents write the code under human direction.                               |

## Features

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/feature-particles.gif" alt="1,250 × 12 % = typed on the calculator: each digit throws sparks, × lights up in magenta, and = sweeps the screen and bursts into particles">
      <h3>Every key has its effect</h3>
      Digits throw cyan sparks, operators a magenta ring, <code>=</code> sweeps the screen and bursts into a hundred particles. All of it is drawn on canvas, outside React, and turns off when the system asks for reduced motion.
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

One pure engine computes in the browser and in the Durable Object that holds each session, so four people always see the same number. One Cloudflare Worker serves the site, the API and the sessions. See [each choice with its reason, and the path of a shared key](docs/architecture.md).

## Engineering

### Quality on every pull request

Types, lint, formatting, unit tests, end-to-end tests against the mockup captures, accessibility on every screen and a design tokens check. A live check watches the production site a few times a day. See [what each check guards](docs/development/ci.md#what-each-check-guards).

### Design system

<p align="center">
  <img src="docs/readme/design-system.png" alt="The design system: neon colors, type specimen, keys and chips built from the tokens" width="100%">
</p>

Colors, type, spacing, glows, motion and the number of particles of each effect are tokens; every component has its guidelines. See [`docs/design/refonte-neon/design-system/`](docs/design/refonte-neon/design-system/README.md).

### Eight years of one codebase

<p align="center">
  <img src="docs/readme/evolution.png" alt="Evolution from 2018 to 2026: Create React App, React 18 and Redux Toolkit, tested engine and modern tooling, edge back-end, neon redesign; tests from 0 to 6,200+, vulnerable packages from 304 to 0, Lighthouse 100 in all four categories" width="100%">
</p>

The calculator started in 2018 as a Create React App. Each migration since then has its decision record and its before and after figures. See [Evolution](docs/evolution.md).

### Built by AI agents, steered by a human

<p align="center">
  <img src="docs/readme/workflow.png" alt="Workflow: the owner directs a master session, which starts one session per ticket in its own worktree; each session checks its change in a browser, passes the CI gate and merges its pull request, and the designer or the owner answers the deviations the sessions note" width="100%">
</p>

Most issues and pull requests are written by Claude Code sessions, one per ticket, each in its own Git worktree. A session checks its change in a browser, writes the tests and merges once the CI is green; a designer agent answers the gaps between the mockups and reality. I set the direction, decide, and keep the last word. See [AI workflow](docs/ai-workflow/overview.md).

## Tech stack

React, TypeScript and Redux Toolkit in the browser, Cloudflare Workers, Durable Objects and D1 on the server, Vite, Vitest and Playwright to build and test. See [the tools of each layer](docs/architecture.md#tech-stack).

## Getting started

```bash
pnpm install    # dependencies and git hooks (Node.js 26, pnpm 12, both pinned)
pnpm start      # the app and its Worker on http://localhost:5173/
pnpm vitest related --run <changed files>                  # the unit tests of a change
pnpm exec playwright test <spec files> --project=chromium  # its end-to-end tests in Chromium
pnpm build      # production build
```

Check locally what a change touches; the CI runs everything. See [Development](docs/development.md#tests).

## Documentation

| Page                                        | What it covers                                               |
| ------------------------------------------- | ------------------------------------------------------------ |
| [Features](docs/features.md)                | How each feature works, and where its code is                |
| [How it computes](docs/engine.md)           | The rules of the engine, the keyboard and the screen readers |
| [Architecture](docs/architecture.md)        | Each choice with its reason, and the tools of each layer     |
| [Development](docs/development.md)          | Setup, tests, commit messages, dependency updates, images    |
| [Deployment](docs/deployment.md)            | The Worker, its previews, its headers and its monitoring     |
| [Decisions](docs/decisions/)                | One record per technical decision                            |
| [Evolution](docs/evolution.md)              | How the stack changed since 2018, with its figures           |
| [AI workflow](docs/ai-workflow/overview.md) | How the agents work on this repository                       |

## Author

A project by **Issoufi Adam**, senior React developer. More of my work on [issoufi.fr](https://issoufi.fr) and [GitHub](https://github.com/AIssoufi).

## License

The code is under the [PolyForm Strict License 1.0.0](LICENSE.md). You may read it, download it and run it for a noncommercial purpose. You may not change it, publish it again or sell it. [Decision 0030](docs/decisions/0030-polyform-strict-license.md) says why.

What belongs to others keeps its own license:

- **Fonts**: [Chakra Petch](public/fonts/chakra-petch/OFL.txt), [JetBrains Mono](public/fonts/jetbrains-mono/OFL.txt) and [Sora](public/fonts/sora/OFL.txt), under the SIL Open Font License 1.1.
- **Icons**: outlines of [Lucide](https://lucide.dev/), under [its ISC and MIT licenses](src/components/Icon/LICENSE-lucide.txt).
- **Logos of Google and GitHub**: trademarks of their owners.
- **Dependencies**: each under the license of its package.
