# Calculator

A pocket calculator with a synced history and live sessions for four people, at
https://calculator.issoufi.fr. React 19 and strict TypeScript (`src/`), one Cloudflare Worker with D1
and Durable Objects (`worker/`).

## Never

- **Deploy by hand** (`pnpm deploy:production`, `pnpm deploy:preview`, `wrangler … --remote`): a push
  deploys a preview and a merge into `master` deploys production, migrations included.
- **Change a pushed migration**, in `migrations/` or under `migrations` in `wrangler.jsonc`:
  Cloudflare applies each one once, so the change would never run. Add the next one.
- **Store personal data that `confidentialite.html` does not name**: that page is a promise to the
  users, and the owner decides to change it, with its English twin, `privacy.html`.
- **Write a secret, or the link or identifier of a private document**, in a file, a commit, an issue
  or a pull request: the repository is public.
- **Edit `design/`, `src/styles/tokens.css` or `docs/deviations/README.md`**: they are exact copies,
  which the next delivery overwrites.

## Rules of this repository

- `src/features/calculator/engine.ts` runs in the browser and in the Worker: keep it pure, or two
  participants would see two results.
- Side effects live in Redux listeners, never in reducers or components, so that the key of another
  participant plays the same effects as a local one.
- The first page has a script budget: load on demand what the solo calculator does not need.
- The interface is in French and in English: a new text is written in both, as
  `docs/features/language.md` says. Code, comments, commits and docs are in English.
- A change of tool or architecture adds its record in `docs/decisions/` and its figures in
  `docs/evolution/` (index in `docs/evolution.md`), in the same pull request.

## Read before

- Running, testing or signing in to the app: the skill `run-calculator`
  (`.claude/skills/run-calculator/SKILL.md`).
- Changing what the product does: the cahier des charges artifact, then its file in the index
  `docs/features.md`.
- A screen or a style: the artifacts `calculator/maquettes` (every screen and its states) and
  `calculator/design-system` (tokens, components), then `docs/styles-and-fonts.md`.
- The calculation, the keyboard or screen readers: `docs/engine.md`.
- The Worker, its database, its headers or the accounts: its file in the index `docs/deployment.md`.
- Writing tests, a red CI, a commit or a dependency: its file in the index `docs/development.md`.
- Taking a ticket, or a choice that nobody made: `docs/ai-workflow/ticket-lifecycle.md`.
