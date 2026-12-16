# Development

## Setup

The project uses Node.js 26, pinned in `.nvmrc` (`nvm use` selects it) and required by the `engines` field of `package.json`: `pnpm install` fails on an older Node.js.

It uses [pnpm](https://pnpm.io/installation) 12.14.0, pinned by the `packageManager` field of `package.json`: an installed pnpm switches to that version by itself.

```bash
pnpm install  # install the dependencies from pnpm-lock.yaml, and the git hooks
pnpm start    # dev server on http://localhost:5173/, with the Worker
pnpm build    # production build: the app in build/, the Worker in build-worker/
pnpm preview  # runs the production build and its Worker on http://localhost:4173/
pnpm check:budget  # after a build: the scripts of the first page, gzipped, against their budget
```

The scripts that the first page loads, the entry script and the chunk it preloads, weigh 96,391 bytes gzipped at most ([decision 0027](decisions/0027-write-the-slices-without-immer.md)). `pnpm check:budget`, which the CI runs after the build, prints their sizes and fails above it. The slices are therefore made with [`createPlainSlice`](../src/utils/createPlainSlice/createPlainSlice.ts), whose reducers return the next state, rather than with `createSlice`, which brings Immer into the main script: ESLint refuses `createSlice` in `src/`.

[Vite](https://vite.dev/) serves and builds the app from [`index.html`](../index.html), with the settings of [`vite.config.js`](../vite.config.js). The files of `public/` are copied as they are to `build/`. The Cloudflare plugin of Vite builds the Worker of [`worker/`](../worker/index.ts) with the settings of [`wrangler.jsonc`](../wrangler.jsonc), and runs it under `pnpm start` and `pnpm preview` in workerd, the runtime of Cloudflare, with the app as its static assets (see [Deployment](deployment.md)). Under `pnpm start`, the Worker leaves the Content-Security-Policy out, which would block the script that Vite writes into the page there; a build sends it whole.

### Accounts on a local Worker

The accounts of [decision 0017](decisions/0017-accounts-with-better-auth-and-d1.md) need a D1 database and secrets, which a fresh checkout has not: `pnpm start` and `pnpm preview` then serve the app signed out, and the Worker answers `/api/auth/*` with a 503. To sign in locally:

```bash
pnpm db:migrate:local  # creates the tables of migrations/ in the local D1 database, under .wrangler/
```

and write the secrets in `.dev.vars`, at the root, which git ignores: `BETTER_AUTH_SECRET` (any long random value, `openssl rand -base64 32`), and the client of a sign-in service that accepts `http://localhost:5173/api/auth/callback/<service>` as its callback URL, such as a GitHub OAuth app of your own (`GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`). `pnpm build` copies `.dev.vars` into `build-worker/`, where `pnpm preview` reads it: build again after changing it. To see the signed-in screens without a sign-in service, insert a user and a session into the local database (`pnpm exec wrangler d1 execute DB --local --command "…"`), then give the browser the cookie `better-auth.session_token` with the token of the session, followed by a dot and its HMAC-SHA-256 by `BETTER_AUTH_SECRET` in base64, the whole URL-encoded, and set `calculator.signedIn` to `1` in its local storage. The tests need none of this: those of the Worker run Better Auth on a `node:sqlite` database in memory, with a fake GitHub, and the end-to-end tests answer the routes of the accounts in the browser.

[`pnpm-workspace.yaml`](../pnpm-workspace.yaml) holds the pnpm settings: pnpm only installs versions published at least 7 days ago, refuses a Node.js that the `engines` field does not allow (`engineStrict`), and runs no install script of a dependency unless `allowBuilds` allows it: none is allowed, since Wrangler finds the binaries of esbuild and workerd in their platform packages. Its `overrides` replace a vulnerable version that a dependency pins, `ws` under Miniflare, until the dependency moves on.

## Styles and fonts

The app follows the design system of [`docs/design/refonte-neon/`](design/refonte-neon/). Every color, length, duration and breakpoint comes from one of its tokens.

- `src/styles/tokens.css` copies its tokens byte for byte: copy a new delivery again, never edit it.
- `src/styles/fonts.css` declares the three families, which the site serves itself: no request goes to Google.
- `src/styles/base.css` sets the page background, the text and the focus ring.
- `src/styles/controls.css` copies the icon buttons, the chips, the fields and the caption of a group of its `components.css`, which the header, the history, the toasts and the Settings panel share.
- `src/styles/dialogs.css` copies its modal and its sheet, which the Share dialog, the sheet of the history and the Settings panel draw on a native `<dialog>`.
- `pnpm test` refuses a value written by hand outside the tokens, but in the legacy files that later tickets rewrite. `node scripts/design-system/check-hard-coded-values.mjs` runs that check alone.

To cut the fonts again, with fontTools in a virtual environment outside the repository:

```bash
python3 -m venv ~/.venvs/fonttools
~/.venvs/fonttools/bin/pip install fonttools==4.60.2 brotli==1.2.1
PATH="$HOME/.venvs/fonttools/bin:$PATH" node scripts/fonts/subset-fonts.mjs
```

[`docs/styles-and-fonts.md`](styles-and-fonts.md) details what the check allows, the fonts and their characters.

## Link previews

[`index.html`](../index.html) describes the site to the apps that show a card for a link: the Open Graph tags, `twitter:card` for the large image card of X, and a canonical link. Their texts are in French, as the interface, and their URLs name the production site, previews included.

The image of the card, [`public/og-image.png`](../public/og-image.png), is a screenshot of the app at 1,200 × 630 after `1250 × 12 % =`. Take it again whenever the look of the app changes, from the live site once the change is deployed, or from a local build:

```bash
node scripts/og-image/capture-og-image.mjs https://calculator.issoufi.fr/
pnpm build && pnpm preview  # then, in another terminal:
node scripts/og-image/capture-og-image.mjs
```

The apps keep a card for days under the same URL: after a new image, ask them to read the page again, such as with the [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/).

A shared link, `/?c=…`, keeps this image, but the Worker gives it its calculation as the title and its own address in `og:url` (see [Deployment](deployment.md#the-preview-of-a-shared-link)).

## App icons

The icons of the app are drawn from the three SVG sources of the designer in [`docs/design/refonte-neon/icones/`](design/refonte-neon/icones/), the sign of the logo:

- `icon.svg`, the sign on its rounded tile with the glow of its bars and two sparks, gives `icon-512.png` and `icon-192.png`, with transparent corners;
- `icon-maskable.svg`, the same art scaled to 80 % on a full-bleed square, inside the safe zone of a maskable icon, gives `icon-maskable-512.png` and `apple-touch-icon.png` (180), opaque;
- `favicon.svg`, the tile and the bars alone, since the logo has no glow under 32px and no sparks under 24px, gives `favicon.ico`, one 32 × 32 PNG image in an ICO file, and is served as it is as `favicon.svg`.

The glow is an SVG filter, so a real browser renders them: after a change of a source, render the six files again, in Chromium with Playwright, from the root of the repository:

```bash
node scripts/icons/render-icons.mjs
```

The script compresses each capture again at the best level of zlib, without loss: the same pixels, about a fifth lighter than Chromium writes them. It writes each file into `public/` and next to its source in the design handoff, the same bytes at each run. `pnpm test` checks that both copies are identical, at their sizes and compressed again, and that the four PNG icons, which the service worker downloads at the first visit, weigh `ICONS_BUDGET_BYTES` at most in all, 200,000 bytes ([`scripts/icons/constants.mjs`](../scripts/icons/constants.mjs), écart #381). [`e2e/icons.spec.ts`](../e2e/icons.spec.ts) checks the sizes and the corners that the manifest and the pages need. Their names do not change, so `public/manifest.json`, the pages and the service worker take a new render as it is.

## README images

The banner, the GIF of the particles and the images of the Features table of the [README](../README.md) are captures of the real app, in [`docs/readme/`](readme/). One script takes all eight in Chromium, with Playwright, in French, at 14:40 in Paris:

- the history, the Share dialog and the sign-in, on a laptop whose history already holds three calculations, each framed as on the mockups;
- a session of three browsers on the real Durable Object: Sarah's cursor on Adam's laptop, Karim's phone while Sarah types, and Adam's laptop once its connection drops. The script ends the session for everyone at the end, so it leaves nothing behind on the site it captures;
- the GIF of `1250 × 12 % =`, filmed in real time with the screencast of Chromium and encoded with [gifenc](https://github.com/mattdesl/gifenc);
- the banner and the three phones, composed with the tokens and the fonts of the app, the banner with the sign of the logo, [`calculatrice-signe.svg`](design/refonte-neon/logo/calculatrice-signe.svg), before the name, sized from the header: `logo-mark` and `space-3` for a name of `fs-logo`.

The history waits for its calculations and the ambient dust before its capture, since a deployment serves their chunks after the calculator shows.

Take them again whenever the look of the app changes, from the live site once the change is deployed, so that the Share dialog shows its address, or from a local build:

```bash
node scripts/readme/capture-readme-images.mjs https://calculator.issoufi.fr/
pnpm build && pnpm preview  # then, in another terminal:
node scripts/readme/capture-readme-images.mjs
```

The other images of the README, the figures, the architecture, the design system, the evolution and the workflow, are drawn from the HTML sources of the designer in [`docs/design/refonte-neon/readme/sources/`](design/refonte-neon/readme/sources/). After a change of a source, render its image again, into `docs/readme/` and into the images of the target README of the designer, by its name:

```bash
node scripts/readme/render-designer-images.mjs numbers evolution
```

The logo at the top of the README is the designer's, copied unchanged from [`docs/design/refonte-neon/logo/`](design/refonte-neon/logo/): [`logo-dark.svg`](readme/logo-dark.svg) is `calculatrice-logo.svg`, which GitHub shows on its dark theme, and [`logo-light.svg`](readme/logo-light.svg) is `calculatrice-logo-fond-clair.svg`, on its light theme. Copy them again after a change of the designer. `pnpm test` checks that both copies are identical to their files, that the README and the target README of the designer open on the logo, and that every image they show from the repository exists.

## Tests

Locally, check what a change touches, and leave the whole suites to the CI, which runs every check on each pull request (its jobs are listed at the end of this section):

```bash
pnpm exec eslint <changed files>                           # ESLint on the changed files
pnpm exec prettier --check <changed files>                 # Prettier on the changed files
pnpm typecheck                                             # TypeScript, after a change of TypeScript
pnpm vitest related --run <changed files>                  # the unit tests of the change
node --test <spec files>                                   # the tests of a changed script of scripts/
pnpm exec playwright test <spec files> --project=chromium  # the end-to-end specs the change touches
pnpm build                                                 # the build, when the change can break it
```

- Outside the CI, Vitest runs 2 workers at most (`maxWorkers` in [`vite.config.js`](../vite.config.js)) and Playwright 1 (`workers` in [`playwright.config.js`](../playwright.config.js)), so that a run leaves room for the rest of the machine; the CI keeps their defaults. Both read any non-empty `CI` as the CI.
- Vitest relates `vite.config.js`, `package.json`, [`src/setupTests.ts`](../src/setupTests.ts) and what it imports to every test of the app: naming one of them runs the whole suite, so leave them out of the list, and that run to the CI.
- A local run of a spec starts the preview server alone. The spec of the dev server and its server run on the CI, or locally with `E2E_DEV_SERVER=1`.
- Run a whole suite locally only when the CI cannot show a failure. Wait for the CI of a pull request with `gh pr checks <pr> --watch --fail-fast`, in the background rather than in a loop.

The sessions of the [AI workflow](ai-workflow/overview.md) share one small server, so they follow this rule strictly: see [Targeted locally, in full in the CI](ai-workflow/checks.md#targeted-locally-in-full-in-the-ci). The scripts of `package.json` run each check on the whole repository, as the CI does:

```bash
pnpm lint          # ESLint, as in the CI
pnpm format        # Prettier: formats every file
pnpm format:check  # Prettier: fails on a file that is not formatted, as in the CI
pnpm typecheck     # TypeScript, as in the CI
pnpm test          # a single run of the unit tests, as in the CI
pnpm test:watch    # watch mode: re-runs the tests of the changed files
pnpm test:e2e      # the end-to-end tests of the production build in Chromium, as in the CI
```

[ESLint](https://eslint.org/) applies its recommended rules, the [typescript-eslint](https://typescript-eslint.io/) rules to `src/` and `e2e/`, and to `src/` the React rules of [`@eslint-react/eslint-plugin`](https://eslint-react.xyz/) and the Rules of Hooks of [`eslint-plugin-react-hooks`](https://react.dev/reference/eslint-plugin-react-hooks); its settings are in [`eslint.config.js`](../eslint.config.js).

[Prettier](https://prettier.io/) owns the layout of the code and the docs: two-space indents, single quotes in the scripts and double quotes in JSX, semicolons and lines of 100 characters, set in [`prettier.config.mjs`](../prettier.config.mjs). `eslint-config-prettier` turns off the ESLint rules that would disagree with it. The `pre-commit` hook formats the staged files with Prettier and leaves their unstaged changes out of the commit; `pnpm format` formats every file at once, and your editor can format on save with the Prettier extension. The commit that formatted the whole repository is listed in [`.git-blame-ignore-revs`](../.git-blame-ignore-revs): `git config blame.ignoreRevsFile .git-blame-ignore-revs` makes `git blame` skip it, as GitHub does.

The app is written in [TypeScript](https://www.typescriptlang.org/), in strict mode. Vite and Vitest strip the types without checking them, so `pnpm typecheck` runs `tsc` on `src/`, with the settings of [`tsconfig.json`](../tsconfig.json), then on `e2e/`, with those of [`e2e/tsconfig.json`](../e2e/tsconfig.json), then on the Worker, `worker/`, with the types of the Workers runtime of [`worker/tsconfig.json`](../worker/tsconfig.json), then on the specs of the Worker, which Vitest runs in Node.js, with the types of Node.js too, of [`worker/tsconfig.spec.json`](../worker/tsconfig.spec.json), and fails on any type error. The configuration files and the scripts of `scripts/` stay in JavaScript.

`tsc` is TypeScript 7.0, the native compiler, installed under the alias `typescript7`. TypeScript 7.0 has no JavaScript API, and typescript-eslint accepts TypeScript below 6.1 only, so the package `typescript` is `@typescript/typescript6`, the API of TypeScript 6.0, which typescript-eslint, @eslint-react, commitlint, the scripts of `scripts/design-system/` and `worker/wranglerConfig.spec.ts` import ([decision 0029](decisions/0029-check-the-types-with-typescript-7.md)). `pnpm exec tsc6 --noEmit --project <project>` checks a project with TypeScript 6.0, to compare.

Unit tests sit next to the code they cover and are named `*.spec.ts`, `*.spec.tsx` or, for the scripts of [`scripts/`](../scripts/), `*.spec.mjs`:

- [Vitest](https://vitest.dev/) runs the app tests in [jsdom](https://github.com/jsdom/jsdom), with [Testing Library](https://testing-library.com/) and the [jest-dom](https://github.com/testing-library/jest-dom) matchers, and the tests of the Worker in Node.js, with fake static assets; its settings are in [`vite.config.js`](../vite.config.js).
- A test fails when it prints an error or a warning to the console, such as a warning of React on an `act` that was not awaited: Vitest shows an agent a compact report that hides the output of a passing test, so [`src/setupTests.ts`](../src/setupTests.ts) guards `console.error` and `console.warn` with [`guardConsole`](../src/utils/consoleGuard/consoleGuard.ts). The message still prints, and the error of the test quotes it. A test that expects a message spies on the method, `vi.spyOn(console, 'error').mockImplementation(() => {})`. The guard drops the warnings of Redux Toolkit on a slow check of the state, which depend on the load of the machine rather than on the test. `pnpm vitest run --reporter=default` shows the whole output.
- A test of a component that loads its code on demand, such as the dialog « Partager ce calcul », calls [`prepareLazyChunk`](../src/app/testUtils.tsx) beside its `describe`, with the module of the chunk: the helper imports it once before the tests, so that Vite transforms it before the first render, and raises the timeout of the `findBy…` queries of the file to the 4,000 ms of `LAZY_CHUNK_TIMEOUT_MS`, under the 5 s default timeout of a test. A test that looks for the component with `getBy…` once the load is over waits for it with `await act(() => vi.dynamicImportSettled())`: on a machine loaded by other runs, the load alone took longer than the 1,000 ms that `findBy…` waited by default.
- `pnpm test` first runs the tests of the scripts once, `scripts/**/*.spec.mjs`, those of the commit tooling, of the live check (see [Deployment](deployment.md)), of the Dependabot check (see [Dependency updates](#dependency-updates)), of the fonts and of the values written by hand (see [Styles and fonts](#styles-and-fonts)), and of the service worker, in a fake scope of a worker (see [Offline](features.md#offline)), with the Node.js test runner.

jsdom does no layout, so the end-to-end tests of [`e2e/`](../e2e/) check the production build in a real browser: [Playwright](https://playwright.dev/) runs them in Chromium, with the settings of [`playwright.config.js`](../playwright.config.js). `pnpm test:e2e` builds the app, serves the build with its Worker with `pnpm preview` on port 4173, and, on the CI or with `E2E_DEV_SERVER=1`, starts the dev server, `pnpm start`, on the next port. It checks that React starts on the page of the dev server, which leaves the Content-Security-Policy out, that the Worker sends the headers of `_headers`, answers an app route with the page and an unknown path with the 404 page, that it computes with the keyboard and the mouse, that the page fits a phone, a tablet, a laptop and a desktop, laptop windows lower than `bp-tall`, without scrolling from 642px high, a phone in landscape, without scrolling from 284px high, its keys losing height below 384px but never below `hit-min`, a 320px phone and a laptop at 200 % zoom, with the screen at the minimum height of its layout, every key whole, on top and still while a calculation is typed, and a long expression ending with its last terms, that an armed operator shows on its key and on the screen and reads as pressed, that the focus ring stays on it, that = keeps its amber background under the pointer and that forced colors outline the keys, that the calculator matches the captures of the design system pixel by pixel, text included, the card of a shared calculation and the dialog « Partager ce calcul » too, and Inviter part by part, 4px taller than its capture from the rounding of its spacing to the tokens, with its logo in place and at its size, with the effects off and a fixed random seed, that the particles draw when the effects are on, nothing when the system asks for less motion, and never over the result while `=` clears its line, nor over the footer link in landscape, that each calculation is kept in the local storage across visits and shows in the panel of the history, which stays closed once closed, that a row lights up on hover and opens its actions on a press only, that « Réutiliser » puts a result back for the next calculation, that the chip « Ajouter une note » opens the history on the field of the note, in the panel or the sheet, and shows only where it leaves the keys still, that a deleted calculation comes back with « Annuler », that a press of the pointer reaches a row lower down after a deletion, that a copied result reaches the clipboard as a spreadsheet reads it back, that the search field types nothing in the calculator, that the sheet of a phone closes with Escape, « Fermer » or a drag and gives the focus back, with its toast, that the toast of the page never covers a key nor goes past the window, in the header of a phone, and at the top of the column of the screen in landscape, that a shared link shows its calculation in its card and on the screen, ready to go on, keeps it in the history with its note or closes, says when it cannot be read, loads the share code only for a link, sits above the body where both fit, the history panel aligned on the body, and over the top of the screen elsewhere, the keys still and the tools of the header pressable, and plays the effects of `=` on opening, nothing when the system asks for less motion, that the dialog « Partager ce calcul » opens from a row and closes with Escape back to it, copies a link that opens the calculation again and a text, leaves the note out, downloads a PNG of 1,200 × 630 named `calcul-150.png` with no change to the Content-Security-Policy, opens the share menu of the system where there is one, loads the share code only on demand, opens above the history sheet with one toast, scrolls in landscape and on narrow windows with its card 200px high, keeps the field of the link 160px wide, and keeps its switch readable on keyboard focus and in forced colors, that the six actions of a row keep `hit-min` at every size, that a chunk of the history that fails to load leaves the calculator working, says so and reloads the page, that a tab that missed the writes of another erases none of its calculations, that a storage holding unreadable data or refused by the browser leaves the calculator working, that the fonts load from the site only, that the icons, the manifest and the color of the browser match the design system, that the app opens and computes without a network after a first visit, a shared link included, and shows a new deployment on the next visit, whose service worker replaces the cache, and that the page describes itself to the link previews without JavaScript, the image of its card built at the size its tags declare, under 300 KB, a shared link with its calculation as the title and the image of the site, under the same headers, and a link that does not read with the card of the site.

`pnpm test:e2e` also checks accessibility: [`@axe-core/playwright`](https://www.npmjs.com/package/@axe-core/playwright) runs [axe](https://github.com/dequelabs/axe-core) on the calculator and the not found page, at the widths of a phone, a tablet, a laptop and a desktop, and on the calculator in landscape, then on the history with calculations, a pinned one and a selected row, in its panel or its sheet, and on the chip « Ajouter une note », the field of the note and the saved note, where the chip shows, and on the card of a shared calculation and the dialog « Partager ce calcul », with « Partager… », in portrait and in landscape, then on Inviter, before its session exists, for its host with « Retirer » and the confirmation of the end, and on the shared calculator of a guest with its Inviter, in each layout. It fails on any violation of the WCAG 2.0, 2.1 and 2.2 rules of levels A and AA, or of the best practices of axe, and names each rule.

The shared sessions run in [`e2e/session.spec.ts`](../e2e/session.spec.ts) through the Worker and its Durable Object, from two browser contexts. [`e2e/invite.spec.ts`](../e2e/invite.spec.ts) opens a session the same way from « Calculer à plusieurs », which a second browser joins, and checks Inviter: the first name it asks first, the copied link, the rename, the role of the guests, « Retirer », the end of the session, the toast of a departure, a session given up before its link goes out, the buttons of a session under the keys of a phone and as icons in landscape, and Inviter in forced colors and at 200 % zoom. [`e2e/session-screens.spec.ts`](../e2e/session-screens.spec.ts) answers the WebSocket of the session itself, with `routeSession` of [`e2e/utils.ts`](../e2e/utils.ts), to show each screen of the page of an invitation link, a slow or a dropped connection included, with the banner of a dropped connection as wide as the calculator and the panel beside it, centered on the calculator alone, inside the window of a phone and in the column of the header in landscape, and the cursor, the name and the initial of another participant, in forced colors and at 200 % zoom too; the accessibility and the visual specs open the same screens that way, and compare the shared calculator of a host while a guest plays with the captures Collab and CollabMobile, part by part.

The history of an account syncs in [`e2e/history-sync.spec.ts`](../e2e/history-sync.spec.ts) between two browser contexts signed in to the same account, whose routes of the Worker the spec answers from one history it keeps, stamped as the Worker does: a calculation made in one browser shows in the other, a calculation made offline waits with the pill « Hors ligne · 1 en attente » and leaves once the network is back, and the history of a device joins the account through the import dialog, once, offline too, with the banner of an import that waits. A sync that fails over the history shows « Synchronisation impossible. », and a tab open before another tab signed in follows its sign-in and its sign-out. The other signed-in specs answer an empty history of the account with `signInAsMockupUser`. The accessibility spec runs axe on the import dialog, before and after the import, and on the history and the header while they load, and the visual spec compares the dialog with the capture Import, part by part, and the skeletons of the history and of the avatar with the capture Loading, each request left unanswered.

The settings of an account sync in [`e2e/settings-sync.spec.ts`](../e2e/settings-sync.spec.ts) between two browser contexts, whose routes of the Worker the spec answers from the settings it keeps: the effects of a browser reach the other once « Synchroniser aussi les réglages » is on, and stay on each browser once it is off, and a change the Worker refuses puts the switch back with the toast « Réglage non enregistré ». The visual spec compares the switch, on, its label and its hint with the capture Account.

The pages of the end-to-end tests register no service worker, but in [`e2e/offline.spec.ts`](../e2e/offline.spec.ts) and the test of the headers that registers it: a worker answers from its cache the requests that `page.route` would see. The test of a new deployment serves a copy of the build on a port of its own, with the `preview` of Vite, and changes its files.

Playwright installs no browser by itself: run `pnpm exec playwright install chromium` once. A port already taken fails the run, rather than testing another app: `E2E_PORT=4273 pnpm test:e2e` serves the build on another port, and the dev server on the next one, unless `E2E_DEV_PORT` gives it another. Outside the CI, one worker runs the tests one after the other, and the spec of the dev server runs only with `E2E_DEV_SERVER=1`: `E2E_DEV_SERVER=1 pnpm exec playwright test e2e/dev-server.spec.ts`. Every test may run beside the other tests of its file (`fullyParallel`), so that the shards of the CI split the suite by test rather than by file: the accessibility spec alone takes about 3 minutes on one worker. `E2E_BASE_URL=<URL> pnpm test:e2e` runs the tests, but those of the dev server, against a deployment instead, such as the preview of a pull request, after a `pnpm build` of the same commit, which a few tests read.

A failed end-to-end test leaves its trace, `trace.zip`, a screenshot of its page, `test-failed-1.png`, and its error with the accessibility tree of the page, `error-context.md`, in a folder of `test-results/` named after the spec and the test, which the list of the failures names; a passed test leaves nothing. `pnpm exec playwright show-trace <folder>/trace.zip` opens the trace, or drop the file on [trace.playwright.dev](https://trace.playwright.dev/): each action with the page before and after it, the console and the requests. On the CI, each shard of the end-to-end tests uploads its `test-results/` as the artifact `e2e-test-results-shard-<i>-attempt-<n>` of the run, `-shard-2-attempt-1` for the first attempt of the second shard and `-shard-2-attempt-2` for its first re-run, kept 7 days: download it from the summary of the run, or with `gh run download <run id> --name e2e-test-results-shard-2-attempt-1`. A failed test is not retried, so a flaky test fails the run instead of passing on a second try.

The [CI workflow](../.github/workflows/ci.yml) runs on every pull request and every push to `master`, as parallel jobs ([decision 0028](decisions/0028-check-locally-what-a-change-touches-and-everything-in-parallel-ci-jobs.md)). Each one installs the dependencies with `pnpm install --frozen-lockfile`, which fails when `pnpm-lock.yaml` does not match `package.json`, then:

1. « Audit, lint, check the types and build » audits the dependencies with `pnpm audit --audit-level=moderate`, lints the code, checks the formatting and the types, builds the app and checks the script budget of the first page (`pnpm check:budget`);
2. « Run the unit tests » runs the tests once, `pnpm test`;
3. « Run the end-to-end tests in Chromium (1/3) », `(2/3)` and `(3/3)` each run a third of the end-to-end tests, `pnpm test:e2e --shard=<i>/3`: the smoke, visual, security header and accessibility tests and the spec of the dev server. Each shard builds and serves the app itself, caches Chromium between runs until Playwright changes, and uploads the trace and the screenshot of each failed test; a failed shard lets the others finish.

A moderate or higher advisory against the lockfile, a lint error, a file that Prettier would format, a type error, a failed build, a script budget exceeded, a failing unit test or a failing smoke, visual, security header or accessibility test in Chromium fails its job. On a pull request, one more job checks the commit messages and the title (see [Commit messages](#commit-messages)). The run lasts as long as its longest job.

The [Audit workflow](../.github/workflows/audit.yml) runs the same `pnpm audit --audit-level=moderate` on `master` every Monday, and on demand from the Actions tab, so an advisory published against an unchanged lockfile fails a run. Like the [Live check](deployment.md), GitHub turns it off after 60 days without activity: turn it back on with `gh workflow enable audit.yml`. Run the same command locally: it reads the lockfile and needs no install.

## Commit messages

Every commit follows [Conventional Commits](https://www.conventionalcommits.org/) and names its ticket with a `Refs: CALC-<n>` git trailer, in the last paragraph of the message, next to `Co-Authored-By`:

```text
feat: add a percent key

Refs: CALC-17
Co-Authored-By: Jane Doe <jane@example.com>
```

- `pnpm install` installs three [husky](https://typicode.github.io/husky/) hooks. `pre-commit` formats the staged files (see [Tests](#tests)). `commit-msg` runs [commitlint](https://commitlint.js.org/), which refuses a message without a conventional header or a valid `Refs:` trailer. On a `CALC-<n>` branch, `prepare-commit-msg` adds `Refs: CALC-<n>` when the message has no `Refs:` trailer.
- On every pull request, the CI checks each commit, and checks that the title is a conventional header.
- Write a breaking change as a `BREAKING-CHANGE:` trailer, with a dash, or in a paragraph of its own above the trailers: git does not read `BREAKING CHANGE:` as a trailer, since its key has a space, so a `Refs:` line in the same paragraph is usually not found.
- Merge commits, reverts and the commits of release-please and Dependabot are ignored. The rule applies from now on: older commits are not rewritten.

The rules live in [`commitlint.config.mjs`](../commitlint.config.mjs) and [`scripts/commits/`](../scripts/commits/).

## Dependency updates

[Dependabot](https://docs.github.com/code-security/dependabot) proposes updates every week, with the settings of [`.github/dependabot.yml`](../.github/dependabot.yml):

- one pull request for all the minor and patch updates of npm packages;
- one pull request for each major npm update;
- one pull request for all the GitHub Actions updates; the CI pins each action by full commit SHA, with its version in a comment on the same line (Dependabot updates both);
- no release younger than 7 days, like pnpm;
- the Node.js of `.nvmrc`, which Dependabot installs before it runs pnpm, so `engineStrict` holds for it as for the CI ([0014](decisions/0014-move-to-node-26.md#dependabot-npm-updates)).

Its titles are conventional (`chore(deps):`, `chore(deps-dev):`, `ci(deps):`), although the CI skips the title check for bots and ignores the commits that Dependabot signs off.

A failed run of « Dependabot Updates » opens no pull request and shows only in the Actions tab: the npm runs failed four weeks in a row in November 2026 before anyone noticed. The [Dependabot check workflow](../.github/workflows/dependabot-check.yml) runs every day, since Dependabot picks the day and the time of its weekly runs, and on demand from the Actions tab. For each ecosystem, npm and GitHub Actions, it reads the last weekly run, leaving out the runs that refresh one pull request after a rebase or a `@dependabot` command, and keeps one issue labelled `dependabot-failure` in step with it:

- a failed run opens the issue `Dependabot npm updates failed` (or `… GitHub Actions …`) with the link of the run, or comments on the issue already open, never a second one;
- each run is reported once, so the daily check stays quiet until the next weekly run, and an issue closed by hand stays closed until another run fails;
- a run that succeeds says so on the open issue and closes it.

It runs [`scripts/dependabot-check/report-failed-runs.mjs`](../scripts/dependabot-check/report-failed-runs.mjs) with the token of the workflow, allowed to read the repository and its Actions and to write its issues, and nothing else. [Its tests](../scripts/dependabot-check/report-failed-runs.spec.mjs) run against a fake GitHub API. To try it on an older failed run, start it from the Actions tab with the id of that run as `run-id`, or run it locally:

```sh
GITHUB_TOKEN=$(gh auth token) node scripts/dependabot-check/report-failed-runs.mjs AIssoufi/calculator
GITHUB_TOKEN=$(gh auth token) RUN_ID=<run id> node scripts/dependabot-check/report-failed-runs.mjs AIssoufi/calculator
```

A run of the check fails, and GitHub notifies the last person who changed its cron line, when GitHub refuses a request or gives no readable answer. Like the Audit, GitHub turns it off after 60 days without activity: turn it back on with `gh workflow enable dependabot-check.yml`.
