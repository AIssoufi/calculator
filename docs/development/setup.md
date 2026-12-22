# Setup

The project uses Node.js 26, pinned in `.nvmrc` (`nvm use` selects it) and required by the `engines` field of `package.json`: `pnpm install` fails on an older Node.js.

It uses [pnpm](https://pnpm.io/installation) 12.14.0, pinned by the `packageManager` field of `package.json`: an installed pnpm switches to that version by itself.

```bash
pnpm install  # install the dependencies from pnpm-lock.yaml, and the git hooks
pnpm start    # dev server on http://localhost:5173/, with the Worker
pnpm build    # production build: the app in build/, the Worker in build-worker/
pnpm preview  # runs the production build and its Worker on http://localhost:4173/
pnpm check:budget  # after a build: the scripts of the first page, gzipped, against their budget
```

The scripts that the first page loads, the entry script and the chunk it preloads, weigh 96,391 bytes gzipped at most ([decision 0027](../decisions/0027-write-the-slices-without-immer.md)). `pnpm check:budget`, which the CI runs after the build, prints their sizes and fails above it. The slices are therefore made with [`createPlainSlice`](../../src/utils/createPlainSlice/createPlainSlice.ts), whose reducers return the next state, rather than with `createSlice`, which brings Immer into the main script: ESLint refuses `createSlice` in `src/`.

[Vite](https://vite.dev/) serves and builds the app from [`index.html`](../../index.html), with the settings of [`vite.config.js`](../../vite.config.js). The files of `public/` are copied as they are to `build/`. The Cloudflare plugin of Vite builds the Worker of [`worker/`](../../worker/index.ts) with the settings of [`wrangler.jsonc`](../../wrangler.jsonc), and runs it under `pnpm start` and `pnpm preview` in workerd, the runtime of Cloudflare, with the app as its static assets (see [Deployment](../deployment/build-and-headers.md)). Under `pnpm start`, the Worker leaves the Content-Security-Policy out, which would block the script that Vite writes into the page there; a build sends it whole.

[`pnpm-workspace.yaml`](../../pnpm-workspace.yaml) holds the pnpm settings: pnpm only installs versions published at least 7 days ago, refuses a Node.js that the `engines` field does not allow (`engineStrict`), and runs no install script of a dependency unless `allowBuilds` allows it: none is allowed, since Wrangler finds the binaries of esbuild and workerd in their platform packages. Its `overrides` replace a vulnerable version that a dependency pins, `ws` under Miniflare, until the dependency moves on.
