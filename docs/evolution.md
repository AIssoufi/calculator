# Evolution

How the project's stack changed, era by era, oldest first. Each tool change has its Architecture Decision Record in [`decisions/`](decisions/). One file per era, with its figures before and after: read the one you need.

| Era                                                                                        | Read it when                                                             |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| [2018: a Create React App with Redux, on GitHub Pages](evolution/create-react-app.md)      | You want to know how the project started                                 |
| [2023: English names, React 18 and Redux Toolkit](evolution/react-18-and-redux-toolkit.md) | You look for the first modernization, or for the end of Yarn             |
| [2026: CI, Cloudflare Pages and a tested engine](evolution/ci-and-cloudflare-pages.md)     | You look for the first CI, the first tests or the move from GitHub Pages |
| [2026: Vite, Vitest, pnpm and ESLint](evolution/vite-vitest-and-pnpm.md)                   | You look for what replaced Create React App, Jest and npm                |
| [2026: TypeScript](evolution/typescript.md)                                                | You look for the move from JavaScript to strict TypeScript               |
| [2026: React 19, Redux Toolkit 2 and React Redux 9](evolution/react-19.md)                 | You look for the major updates of React and Redux, or their weight       |
| [2026: Dependabot proposes the updates](evolution/dependabot.md)                           | You look for when the updates became automatic                           |
| [2026: smoke tests of the production build in Chromium](evolution/smoke-tests.md)          | You look for the first Playwright tests and what they cost               |
| [2026: security headers](evolution/security-headers.md)                                    | You look for when the site got its Content-Security-Policy               |
| [2026: the Live check](evolution/live-check.md)                                            | You look for why and when production is checked from outside             |
| [2026: Prettier formats every file](evolution/prettier.md)                                 | You look for the commit that formatted the repository                    |
| [2026: the pre-commit hook](evolution/pre-commit-hook.md)                                  | You look for what a commit runs, and how long it takes                   |
| [2026: accessibility tests with axe](evolution/accessibility-tests.md)                     | You look for when axe joined the end-to-end tests                        |
| [2026: Node.js 26](evolution/node-26.md)                                                   | You look for what the move from Node.js 24 changed                       |
| [2026: ESLint 10 and @eslint-react](evolution/eslint-10.md)                                | You look for what replaced `eslint-plugin-react`                         |
| [2026: a service worker opens the app offline](evolution/offline.md)                       | You look for what the service worker weighs and changes                  |
| [2026: the neon redesign](evolution/neon-redesign.md)                                      | You look for what the redesign, the Worker and the accounts changed      |
| [2026: the calculator in English](evolution/two-languages.md)                              | You look for what the second language weighs                             |
| [2026: the choice of the language](evolution/language-choice.md)                           | You look for what the choice of the language weighs                      |

## Figures

| File                                                               | Read it when                                                             |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| [How the figures are measured](evolution/method.md)                | You add an era, measure a figure again, or compare two tables            |
| [Current state](evolution/current-state.md)                        | You want the latest full measure: sizes, tests, dependencies, Lighthouse |
| [Baseline of the TypeScript era](evolution/typescript-baseline.md) | You need the commands behind the figures of the Vite and later eras      |
| [Baseline of the npm eras](evolution/npm-baseline.md)              | You need the commands behind the figures of 2018, 2023 and the first CI  |
