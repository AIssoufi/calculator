# Calculatrice

<p align="center">
  <img src="public/images/capture.png" alt="capture d'écran">
</p>

## [Démo](https://calculator.issoufi.fr)

## Lancer le projet

The project uses Node.js 26, pinned in `.nvmrc` (`nvm use` selects it) and required by the `engines` field of `package.json`: `pnpm install` fails on an older Node.js.

It uses [pnpm](https://pnpm.io/installation) 12.14.0, pinned by the `packageManager` field of `package.json`: an installed pnpm switches to that version by itself.

```bash
pnpm install  # install the dependencies from pnpm-lock.yaml, and the git hooks
pnpm start    # dev server on http://localhost:5173/
pnpm build    # production build in build/
pnpm preview  # serves the production build on http://localhost:4173/
```

[Vite](https://vite.dev/) serves and builds the app from [`index.html`](index.html), with the settings of [`vite.config.js`](vite.config.js). The files of `public/` are copied as they are to `build/`.

[`pnpm-workspace.yaml`](pnpm-workspace.yaml) holds the pnpm settings: pnpm only installs versions published at least 7 days ago, refuses a Node.js that the `engines` field does not allow (`engineStrict`), and runs no install script of a dependency unless it is listed in `allowBuilds` (none needs one).

## How it computes

The calculator works like a basic pocket calculator: it evaluates from left to right, so `2 + 3 × 4 =` gives `20`.

- An operator applies the previous one and shows the running total; two operators in a row keep the last one.
- `=` shows the result: an operator continues from it, a digit starts a new calculation.
- `=` pressed again repeats the last operator and operand on the result: `2 + 3 = =` gives `8`, then `11`.
- `%` after a pending `+` or `-` takes that share of the running total: `200 + 10 % =` gives `220`, and `100 - 20 % =` gives `80`. Otherwise it divides the number by 100: `50 × 10 % =` gives `5`, and `5 %` gives `0,05`.
- `C` clears the number being typed, then the key turns into `AC`, which resets everything.
- Results are rounded to 12 significant digits, and a division by zero shows `Erreur`. An integer is shown in full while it is exact (up to `2^53 - 1`); past that, or when its integer part fills the 12 digits, so that rounding drops its fraction, a result is shown in exponent notation, such as `1,52415787502e+16`, so a rounded value never looks exact.
- A sum or a difference of operands below `10^15` first keeps 15 significant digits of its larger operand, which drops the float noise left when close values cancel out: `0.1 + 0.2 - 0.3 =` gives `0`, not `5.55111512313e-17`. It never drops the whole fraction of a result whose integer part fills the 12 digits, which would then look exact.

The logic lives in a pure, framework-free engine, [`src/features/calculator/engine.ts`](src/features/calculator/engine.ts): each key press is a function from one state to the next. Next to it, and outside it, [`expression.ts`](src/features/calculator/expression.ts) follows the same key presses to write the expression shown above the result, and [`format.ts`](src/features/calculator/format.ts) writes the numbers of the engine in French: a narrow no-break space between thousands, a decimal comma and the minus sign U+2212, as in `−1 250,75`. The Redux slice hands each key press to the engine and to `expression.ts`.

## Keyboard and screen readers

Every key is a button: Tab reaches it and outlines it, and Enter or Space presses it. The keyboard also works from anywhere on the page, except in a field, which keeps the keys typed in it, and while the sheet of the history is open:

| Keyboard            | Key                                                               |
| ------------------- | ----------------------------------------------------------------- |
| `0` to `9`          | the digit                                                         |
| `.` or `,`          | `,`                                                               |
| `+`, `-`, `*`, `/`  | the operator                                                      |
| `=` or Enter        | `=`, unless a button or link has the focus: Enter then presses it |
| Escape or Backspace | `C`, then `AC`                                                    |
| `%`                 | `%`                                                               |

A key held down on the keyboard shows pressed. A key combined with Ctrl, Cmd or Alt is left to the browser, such as Ctrl and `-` to zoom out. Screen readers announce each change of the result, but not the expression above it, and read the symbol keys by their names, such as "Multiplier".

The page has shortcuts of its own, listened to by [`PageShortcuts`](src/features/shortcuts/PageShortcuts/PageShortcuts.tsx) and matched by `matchPageShortcut` in [`utils.ts`](src/features/shortcuts/utils.ts), also ignored in a field and for a key held down:

| Keyboard                  | Action                                                                                    |
| ------------------------- | ----------------------------------------------------------------------------------------- |
| `H`                       | opens or closes the history, in its panel or its sheet, as the button « Historique » does |
| Ctrl C, or Cmd C on a Mac | copies the result, unless text is selected or a dialog is open: the browser copies then   |

The result is also a button, « Copier le résultat », right after « Historique » in the order of Tab: a click or Enter on it copies the result. The copied text is the number as a spreadsheet reads it back, `2501,5` for « 2 501,5 », and the toast « Copié » confirms it, with a small cyan burst when the effects play. One listener writes every copy of the app, from the screen, the history or the Share dialog, to the clipboard.

## Styles and fonts

The app follows the design system of [`docs/design/refonte-neon/`](docs/design/refonte-neon/). Every color, length, duration and breakpoint comes from one of its tokens.

- `src/styles/tokens.css` copies its tokens byte for byte: copy a new delivery again, never edit it.
- `src/styles/fonts.css` declares the three families, which the site serves itself: no request goes to Google.
- `src/styles/base.css` sets the page background, the text and the focus ring.
- `src/styles/controls.css` copies the icon buttons, the chips and the fields of its `components.css`, which the header, the history and the toasts share.
- `pnpm test` refuses a value written by hand outside the tokens, but in the legacy files that later tickets rewrite. `node scripts/design-system/check-hard-coded-values.mjs` runs that check alone.

To cut the fonts again, with fontTools in a virtual environment outside the repository:

```bash
python3 -m venv ~/.venvs/fonttools
~/.venvs/fonttools/bin/pip install fonttools==4.60.2 brotli==1.2.1
PATH="$HOME/.venvs/fonttools/bin:$PATH" node scripts/fonts/subset-fonts.mjs
```

[`docs/styles-and-fonts.md`](docs/styles-and-fonts.md) details what the check allows, the fonts and their characters.

## Particles

Each key press plays the particles of the design system (« Particules et mouvement » of its README), from [`src/features/effects/`](src/features/effects/):

- `engine/` ports `sparks.js` of the design system, with no dependency. The colors, lives, counts, durations and sizes come from `tokens.css`, read once at start.
- The engine loads on demand (`import()`), in a chunk of its own of about 4.4 kB gzipped, once the page has rendered: the calculator shows and computes first, and the dust starts a moment later. Until the engine loads, and if it never does, offline after a deployment, keys play no effect.
- `Effects` draws two canvases over the whole viewport, hidden from assistive technologies, from clicks and in forced colors: the dust under the calculator, and the bursts above it.
- A listener of the Redux listener middleware compares the states before and after each key press, and plays its effects from the key pressed. A key typed on the keyboard plays from its button.
- `=` clears the line between the screen and the keys: under the screen, or down the joint between them in landscape, where its particles leave toward the keys. Meanwhile, the bursts never draw over the result.
- The Envol flies in an arc between the screen and the history, when its row shows: in amber to the new row, once the line of `=` has cleared, and in cyan from a row back to the result after « Réutiliser ».
- The effects follow `prefers-reduced-motion`, live: when the system asks for less motion, nothing is drawn, the loop stops and the screen does not shake.
- The dust draws 30 frames a second on a phone layout, narrower than `bp-compact` or lower than `bp-short`, and on a device too slow to hold 60.

## Local history

Each `=` that applies an operator adds its calculation to a history kept in the browser, from [`src/features/history/`](src/features/history/), with the fields of [decision 0018](docs/decisions/0018-sync-the-history-entry-by-entry.md): an identifier from `crypto.randomUUID()`, the terms of the expression and the result as the engine writes them, a note, a pin, the dates of creation and update, and a deletion mark. `5 =`, `2 + =` and an error add nothing.

- A listener of the Redux listener middleware records the calculation, then writes the whole history to the local storage, under `calculator.history`, after each change.
- The history keeps at most 500 shown entries: the oldest unpinned ones go first, and a pinned one never goes.
- A deleted entry leaves the storage at once: only its mark stays, its identifier and its dates, for 30 days, for the sync to come. « Annuler » puts back the copy kept in memory.
- A storage that is full, refused or holds unreadable data never stops the calculator: the history then starts empty, keeps the valid entries of a damaged storage, or stays in memory for the visit. A history stored in a newer format is never written over.
- Each tab reads the history again when another one writes it, or when it comes back from the cache of the browser. A change made in a tab that missed the writes of another applies to what that tab stored, so that no tab erases the calculations of another.

The button « Historique » of the header shows the history where the layout of the page puts it:

- wider than `bp-wide` and higher than `bp-short`, in a panel beside the calculator, open by default; the button closes and opens it, and the local storage keeps that choice, under `calculator.historyPanel`;
- elsewhere, a phone in landscape included, in a sheet that rises from the bottom: a modal dialog that keeps the focus, first on « Fermer », closed by « Fermer », Escape, a press on the scrim or a drag downwards of a quarter of its height, after which the focus goes back to the button. The keyboard types nothing in the calculator while it is open.

The panel and the sheet show the count of the calculations, « Tout effacer », a search that ignores spaces, case and accents, reads `,` as `.`, and looks in the calculation and in the note apart, and the list: « Épinglés » first, then a group per day, « Aujourd'hui », « Hier », « 3 déc. ». A row lights up under the pointer, and shows its actions while it is selected, after a press of the mouse or the finger, and on a focus from the keyboard: « Réutiliser », which puts the result back on the screen as a new number that the next key continues, closes the sheet and gives the focus to `=`, so that Enter computes what follows; « Copier », which copies the result as a spreadsheet reads it back, `1250,75` or `-7,25`, where the browser allows it; « Note », which opens a field of 60 characters in the row, saved by « OK » or Enter and closed by Escape; « Partager », which opens the dialog « Partager ce calcul » (see Shared calculations); « Épingler » and « Supprimer ». The six actions keep `hit-min`: on a phone narrower than 352px, « Supprimer » goes to the next line, on the right. On a phone in portrait at least `bp-tall-phone` (650px) high and in any wider window at least `bp-tall` high, where it leaves the keys still, the chip « Ajouter une note » shows under the result after `=`, until the next key: it opens the history on the field of the note of that calculation, in the panel or the sheet, and the saved note then takes its place. With the effects on, an amber trail flies from the screen to the new row once the line of `=` has cleared, and « Réutiliser » sends a cyan one from the row back to the result. A toast confirms a copy, or says it failed, and offers « Annuler » for 5 seconds after a deletion or « Tout effacer », which gives the focus back to where it was; the toast of the sheet closes with the sheet, and the toast of the page shows where it never covers a key: in the header of a phone in portrait and of a laptop window lower than `bp-tall`, in the column of the screen of a phone in landscape, and at the bottom elsewhere. The content of the history and the sheet load on demand, the first time they show, so that the main script stays light; a chunk that fails to load, offline or after a deploy, leaves the calculator as it is, and the history empty until the page reloads, since the browser keeps the failure of a module: the toast « Historique indisponible · Recharger » says so each time, and its « Recharger » reloads the page.

## Shared calculations

A calculation travels in the address, with its note, and nothing is stored: `/?c=1250x12%25&n=TVA+facture+Dupont`. From [`src/features/share/`](src/features/share/):

- `c` holds the operands, numbers as the engine writes them followed by `%` for a percent, joined by `+`, `-`, `x` for × or `/`; only `%` is escaped, and a space counts as `+`, as a form decoder reads it. The grammar, at most 1,000 characters, is written in [`calculationCode.ts`](src/features/share/utils/calculationCode.ts).
- `n` holds the note, form-encoded, cleaned as a typed note: 60 characters, without control characters nor changes of direction.
- On opening, the engine replays the calculation and computes its result again: the screen shows it, ready to go on, under the card « Calcul partagé avec vous » with the calculation and its note. « Garder dans mon historique » adds it to the history with its note, and « Fermer » closes the card; both give the focus to `=`. The link leaves the address at once, so that a reload opens an empty calculator.
- A link that cannot be read, or whose calculation has no result, such as a division by zero, shows the toast « Ce lien de calcul est incomplet » and an empty calculator.
- « Partager le calcul », an action of each row of the history, opens the dialog « Partager ce calcul »: the card drawn on a canvas, « Inclure la note » when the calculation has one, the link with « Copier le lien », « Copier en texte » (`1 250 × 12 % = 150 · TVA facture Dupont`), « Télécharger l’image » and « Partager… », the share menu of the system, hidden where the browser has none. The link shows only when the calculator that opens it gives back the result of the row, and the line under the actions says what it carries: the calculation, and the note when it goes. The dialog closes with « Fermer », Escape or a press that starts and ends beside it, and gives the focus back to « Partager le calcul ».
- The image is a PNG of 1,200 × 630, `calcul-150.png`, drawn on a canvas outside the page and downloaded through a link to its `data:` address, with no `blob:` address and no change to the Content-Security-Policy.
- The main script only tells whether the address holds `c`, and opens the dialog by the id of a row; the card, the dialog, the grammar and the replay load on demand, in one chunk (`shareCode.ts`). A card that fails to load leaves the link in the address for a reload; a dialog that fails to load shows the toast « Partage indisponible » with « Recharger ».

## Tests

```bash
pnpm lint          # ESLint, as in the CI
pnpm format        # Prettier: formats every file
pnpm format:check  # Prettier: fails on a file that is not formatted, as in the CI
pnpm typecheck     # TypeScript, as in the CI
pnpm test          # a single run of the unit tests, as in the CI
pnpm test:watch    # watch mode: re-runs the tests of the changed files
pnpm test:e2e      # the smoke tests of the production build in Chromium, as in the CI
```

[ESLint](https://eslint.org/) applies its recommended rules, the [typescript-eslint](https://typescript-eslint.io/) rules to `src/` and `e2e/`, and the React and Rules of Hooks rules to `src/`; its settings are in [`eslint.config.js`](eslint.config.js).

[Prettier](https://prettier.io/) owns the layout of the code and the docs: two-space indents, single quotes in the scripts and double quotes in JSX, semicolons and lines of 100 characters, set in [`prettier.config.mjs`](prettier.config.mjs). `eslint-config-prettier` turns off the ESLint rules that would disagree with it. The `pre-commit` hook formats the staged files with Prettier and leaves their unstaged changes out of the commit; `pnpm format` formats every file at once, and your editor can format on save with the Prettier extension. The commit that formatted the whole repository is listed in [`.git-blame-ignore-revs`](.git-blame-ignore-revs): `git config blame.ignoreRevsFile .git-blame-ignore-revs` makes `git blame` skip it, as GitHub does.

The app is written in [TypeScript](https://www.typescriptlang.org/), in strict mode. Vite and Vitest strip the types without checking them, so `pnpm typecheck` runs `tsc` on `src/`, with the settings of [`tsconfig.json`](tsconfig.json), then on `e2e/`, with those of [`e2e/tsconfig.json`](e2e/tsconfig.json), and fails on any type error. The configuration files and the scripts of `scripts/` stay in JavaScript.

Unit tests sit next to the code they cover and are named `*.spec.ts`, `*.spec.tsx` or, for the scripts of [`scripts/`](scripts/), `*.spec.mjs`:

- [Vitest](https://vitest.dev/) runs the app tests in [jsdom](https://github.com/jsdom/jsdom), with [Testing Library](https://testing-library.com/) and the [jest-dom](https://github.com/testing-library/jest-dom) matchers; its settings are in [`vite.config.js`](vite.config.js).
- `pnpm test` first runs the tests of the scripts once, `scripts/**/*.spec.mjs`, those of the commit tooling, of the live check (see [Deployment](#deployment)), of the fonts and of the values written by hand (see [Styles and fonts](#styles-and-fonts)), with the Node.js test runner.

jsdom does no layout, so the smoke tests of [`e2e/`](e2e/) check the production build in a real browser: [Playwright](https://playwright.dev/) runs them in Chromium, with the settings of [`playwright.config.js`](playwright.config.js). `pnpm test:e2e` builds the app, serves the build with `pnpm preview` on port 4173, and checks that it computes with the keyboard and the mouse, that the page fits a phone, a tablet, a laptop and a desktop, laptop windows lower than `bp-tall`, without scrolling from 642px high, a phone in landscape, a 320px phone and a laptop at 200 % zoom, with the screen at the minimum height of its layout, every key whole, on top and still while a calculation is typed, and a long expression ending with its last terms, that the focus ring stays on an armed operator, that = keeps its amber background under the pointer and that forced colors outline the keys, that the calculator matches the captures of the design system pixel by pixel, text included, the card of a shared calculation and the dialog « Partager ce calcul » too, with its logo in place and at its size, with the effects off and a fixed random seed, that the particles draw when the effects are on, nothing when the system asks for less motion, and never over the result while `=` clears its line, nor over the footer link in landscape, that each calculation is kept in the local storage across visits and shows in the panel of the history, which stays closed once closed, that a row lights up on hover and opens its actions on a press only, that « Réutiliser » puts a result back for the next calculation, that the chip « Ajouter une note » opens the history on the field of the note, in the panel or the sheet, and shows only where it leaves the keys still, that a deleted calculation comes back with « Annuler », that a press of the pointer reaches a row lower down after a deletion, that a copied result reaches the clipboard as a spreadsheet reads it back, that the search field types nothing in the calculator, that the sheet of a phone closes with Escape, « Fermer » or a drag and gives the focus back, with its toast, that the toast of the page never covers a key nor goes past the window, in the header of a phone and in the column of the screen in landscape, that a shared link shows its calculation in its card and on the screen, ready to go on, keeps it in the history with its note or closes, says when it cannot be read, loads the share code only for a link, and never covers the screen or a key, that the dialog « Partager ce calcul » opens from a row and closes with Escape back to it, copies a link that opens the calculation again and a text, leaves the note out, downloads a PNG of 1,200 × 630 named `calcul-150.png` with no change to the Content-Security-Policy, opens the share menu of the system where there is one, loads the share code only on demand, opens above the history sheet with one toast, scrolls in landscape and on narrow windows with its card 200px high, keeps the field of the link 160px wide, and keeps its switch readable on keyboard focus and in forced colors, that the six actions of a row keep `hit-min` at every size, that a chunk of the history that fails to load leaves the calculator working, says so and reloads the page, that a tab that missed the writes of another erases none of its calculations, that a storage holding unreadable data or refused by the browser leaves the calculator working, that the fonts load from the site only, and that the icons, the manifest and the color of the browser match the design system.

`pnpm test:e2e` also checks accessibility: [`@axe-core/playwright`](https://www.npmjs.com/package/@axe-core/playwright) runs [axe](https://github.com/dequelabs/axe-core) on the calculator and the not found page, at the widths of a phone, a tablet, a laptop and a desktop, and on the calculator in landscape, then on the history with calculations, a pinned one and a selected row, in its panel or its sheet, and on the chip « Ajouter une note », the field of the note and the saved note, where the chip shows, and on the card of a shared calculation and the dialog « Partager ce calcul », with « Partager… », in portrait and in landscape. It fails on any violation of the WCAG 2.0, 2.1 and 2.2 rules of levels A and AA, or of the best practices of axe, and names each rule.

Playwright installs no browser by itself: run `pnpm exec playwright install chromium` once. A port already taken fails the run, rather than testing another app: `E2E_PORT=4174 pnpm test:e2e` serves the build on another port.

The [CI workflow](.github/workflows/ci.yml) runs on every pull request and every push to `master`:

1. it installs the dependencies with `pnpm install --frozen-lockfile`, which fails when `pnpm-lock.yaml` does not match `package.json`;
2. it audits the dependencies with `pnpm audit --audit-level=moderate`;
3. it lints the code;
4. it checks the formatting;
5. it checks the types;
6. it runs the tests once;
7. it builds the app;
8. it runs the smoke tests in Chromium, which it caches between runs until Playwright changes.

A moderate or higher advisory against the lockfile, a lint error, a file that Prettier would format, a type error, a failing test or a failed build fails the check. On a pull request, a second job checks the commit messages and the title (see [Commit messages](#commit-messages)).

The [Audit workflow](.github/workflows/audit.yml) runs the same `pnpm audit --audit-level=moderate` on `master` every Monday, and on demand from the Actions tab, so an advisory published against an unchanged lockfile fails a run. Like the Live check below, GitHub turns it off after 60 days without activity: turn it back on with `gh workflow enable audit.yml`. Run the same command locally: it reads the lockfile and needs no install.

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

The rules live in [`commitlint.config.mjs`](commitlint.config.mjs) and [`scripts/commits/`](scripts/commits/).

## Dependency updates

[Dependabot](https://docs.github.com/code-security/dependabot) proposes updates every week, with the settings of [`.github/dependabot.yml`](.github/dependabot.yml):

- one pull request for all the minor and patch updates of npm packages;
- one pull request for each major npm update;
- one pull request for all the GitHub Actions updates; the CI pins each action by full commit SHA, with its version in a comment on the same line (Dependabot updates both);
- no release younger than 7 days, like pnpm.

Its titles are conventional (`chore(deps):`, `chore(deps-dev):`, `ci(deps):`), although the CI skips the title check for bots and ignores the commits that Dependabot signs off.

## Deployment

[Cloudflare Pages](https://pages.cloudflare.com/) builds and hosts the app at https://calculator.issoufi.fr:

- every push to `master` deploys the production site;
- every other branch, pull requests included, gets a preview deployment with its own URL.

The Cloudflare Pages project uses these build settings:

| Setting                | Value                                                   |
| ---------------------- | ------------------------------------------------------- |
| Build command          | `pnpm build`                                            |
| Build output directory | `build`                                                 |
| Node.js version        | read from `.nvmrc` by the build image                   |
| Environment variables  | `PNPM_VERSION=12.14.0`, the version of `packageManager` |

The build image installs the dependencies with pnpm, since it finds `pnpm-lock.yaml`, but it reads the pnpm version from `PNPM_VERSION` only: update the variable whenever `packageManager` changes.

Three files make the build fit Cloudflare Pages:

- [`vite.config.js`](vite.config.js) sets `base` to `./`: the built `index.html` loads its assets with relative paths, so the app works from the root of any domain, previews included.
- [`public/_headers`](public/_headers) is copied into `build/` and sets the cache and security headers:
  - the hashed files under `/assets/` are cached for a year;
  - the page is revalidated on every visit, so a new deployment shows at once;
  - every response gets the security headers, as [`e2e/headers.spec.ts`](e2e/headers.spec.ts) checks:
    - a Content-Security-Policy that loads only the files of the site, forbids any frame around the page and, with Trusted Types, keeps the scripts from writing strings into the page as HTML or code;
    - HSTS, which keeps the browsers on HTTPS for a year;
    - a Permissions-Policy that turns off the camera, the microphone and the geolocation.
- [`public/404.html`](public/404.html) is the page of every path that matches no file of the build, such as a chunk removed by a later deployment:
  - Pages serves it with a 404 status; without it, Pages would answer such paths with `index.html` and a 200;
  - it loads only absolute paths, since it answers at any depth, as [`e2e/not-found.spec.ts`](e2e/not-found.spec.ts) checks.

The [Live check workflow](.github/workflows/live-check.yml) checks the production site on a schedule and on demand from the Actions tab. Its cron asks for a run every hour, at minute 17, but GitHub delays and drops scheduled runs, so runs come hours apart: it is a periodic check, not continuous monitoring ([#81](https://github.com/AIssoufi/calculator/issues/81)).

It runs [`scripts/live-check/check-live-site.sh`](scripts/live-check/check-live-site.sh), which requests the site with curl and fails, with one line naming each failed check, unless:

- the page answers 200, holds `<title>Calculatrice</title>` and sends a Content-Security-Policy header;
- the hashed `assets/index-*.js` and `assets/index-*.css` files that the page references answer 200;
- `/manifest.json` answers 200 with a JSON object;
- `/does-not-exist` answers 404.

Its second step, `Check the production deployment`, covers what the site cannot show: after a failed deployment, Pages keeps serving the previous build.

[`check-production-deployment.sh`](scripts/live-check/check-production-deployment.sh) reads the `Cloudflare Pages` check run of the head of `master` through the GitHub API:

- it fails on the `failure` conclusion and on an answer it cannot read;
- it passes on a success, a build in progress, any other conclusion and a head without that check.

When a run fails, GitHub notifies the last person who changed the cron line. It also turns off a scheduled workflow after 60 days without activity in a public repository such as this one: turn the Live check back on from the Actions tab, or with `gh workflow enable live-check.yml`.

Both scripts need curl and jq only, and `pnpm test` runs their tests:

- `check-live-site.sh` checks any deployment, a preview included, and adds `https://` to a bare host; [its tests](scripts/live-check/check-live-site.spec.mjs) run against a fake site;
- `check-production-deployment.sh` takes a branch or a commit, and `GITHUB_TOKEN` is optional on this public repository; [its tests](scripts/live-check/check-production-deployment.spec.mjs) run against a fake GitHub API.

```bash
scripts/live-check/check-live-site.sh https://calculator.issoufi.fr
scripts/live-check/check-live-site.sh <preview>.calculator-1x0.pages.dev
scripts/live-check/check-production-deployment.sh AIssoufi/calculator master
```

## History

[`docs/evolution.md`](docs/evolution.md) tells how the stack changed era by era, with its figures, and [`docs/decisions/`](docs/decisions/) holds one record per tool decision.

## How AI agents work here

Most issues and pull requests of this repository are written by Claude Code agents: a master agent keeps the board and merges, and one worker agent per ticket works in its own worktree.

See [`docs/ai-workflow/`](docs/ai-workflow/overview.md) for their roles, the ticket lifecycle, the reviews, the journal and the tooling.

## Technos utilisées

- [ReactJS](http://redux.js.org)
- [ReduxJS](http://redux.js.org)
- [TypeScript](https://www.typescriptlang.org/)

## Autres captures d'écran

<p align="center">
<img src="public/images/redux.png" alt="redux">
<img src="public/images/react.png" alt="react">
</p>
