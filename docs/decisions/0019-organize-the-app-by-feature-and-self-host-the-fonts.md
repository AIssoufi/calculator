# 0019. Organize the app by feature, drive side effects from Redux, self-host the fonts

- Date: 2026-12-06
- Status: Accepted; the folders and the fonts are implemented by the pull request of #107, the particles by the pull request of #109, the saving of the history by the pull requests of #110, the engine of the particles on demand by a pull request of #112, and the choice of the effects by the Settings panel of #112, which keeps it in the local storage; the bundle size and Lighthouse figures were measured again after the redesign by the pull request of #118, in the [neon redesign era](../evolution.md#2026-the-neon-redesign) of the evolution

## Context

The redesign adds history, sharing, effects, settings, shared sessions and accounts to a one-screen app. The Content-Security-Policy of `public/_headers` loads everything from the site only (`default-src 'self'`), and the design system names three Google Fonts.

## Decision

- One folder per feature in `src/features/`: `calculator`, `history`, `share`, `effects`, `settings`, `session`, `account`, each with its slice, its components and its tests.
- Side effects listen to Redux actions with the listener middleware of Redux Toolkit: the particles, the saving of the history, the sync queue and the sending of keys in a session. A key pressed by another participant therefore plays the same effects as a local one.
- The particles run in two `<canvas>` elements, the ambient dust under the calculator and the bursts above it, outside React rendering, ported from `docs/design/refonte-neon/effets/sparks.js`, with no new runtime dependency.
- `session` and `account` load on demand (`import()`), so the solo calculator downloads none of their code.
- Chakra Petch, Sora and JetBrains Mono are served from the site as `woff2` files, limited to the Latin subset and the weights the design system uses. No request goes to Google.
- The share image is drawn on a canvas and downloaded; it is never shown through a `blob:` URL, which `img-src 'self'` refuses.

The pull request of #107 laid out the folders and served the fonts:

- The components of the calculator moved from `src/app/Calculator/` to `src/features/calculator/Calculator/`, next to its slice and its engine, which were already there. `src/app/` keeps the store, its hooks and the `App` component. The other features get their folder with the ticket that builds them.
- `public/fonts/` serves Chakra Petch 400 and 500, Sora 400 to 600 in one variable file and JetBrains Mono 400: four `woff2` files, 48,276 bytes in all, each family with its SIL Open Font License. `src/styles/fonts.css` declares them with `font-display: swap`.
- The pull request of #108 (T2) adds Chakra Petch 600 for the logo, as the designer answered to Q28 of [`REPONSES.md`](../design/refonte-neon/REPONSES.md): five `woff2` files, 55,260 bytes in all.
- `scripts/fonts/subset-fonts.mjs` cuts them again with fontTools, from the files of the `google/fonts` repository at a pinned commit, checked by their SHA-256, to the characters that `scripts/fonts/characters.mjs` lists: Basic Latin, the French letters, the minus sign and the signs of the copy. `scripts/fonts/fonts.spec.mjs` checks the files against that list, the budget of 100,000 bytes and the `@font-face` rules. None of the three families has the narrow no-break space that separates thousands in French: the browser draws it with a fallback font (J26 of [`ECARTS.md`](../design/refonte-neon/ECARTS.md)).

The pull request of #109 (T3) runs the particles:

- `src/features/effects/engine/` ports `sparks.js` as `createSparks`, with its API and a `destroy()` that removes every listener and frame. `utils/tokens.ts` reads the colors, lives, counts, durations and sizes from the tokens once at start, and `createEffectsRuntime` hands them to the two engines; speeds, sizes and frictions stay named constants of the module, as the designer answered to J4 of [`ECARTS.md`](../design/refonte-neon/ECARTS.md).
- The `Effects` component draws two `<canvas>` elements, fixed over the whole viewport: the dust under the calculator (`z-ambient`) and the bursts above it (`z-fx`), hidden from assistive technologies and in forced colors. The engines run outside React rendering, in a registry that the listeners read.
- A listener of the listener middleware plans the effects of each key press from the states before and after it, then plays them from the key, which carries a `data-key-id`. A key typed on the keyboard therefore plays from its button, and a key pressed by another participant will play the same way.
- The `effects` slice holds the setting of the effects, which T6 lets the user choose. Without one, the engines follow `prefers-reduced-motion`, live.
- No runtime dependency is added: the main script grows by 8,521 bytes gzipped.

A pull request of #112 (T6) loads the particle engine on demand, to keep the main script within the budget of the redesign (96,391 bytes gzipped) as the next tickets add to it:

- `useEffectsRuntime` loads `createEffectsRuntime` with `import()` once the canvases are mounted, then creates the engines and applies the intensity chosen meanwhile. The registry stays empty until then, and the listeners play no effect, as they already did without a canvas. A chunk that does not load, offline after a deployment, leaves the page without effects.
- The main script shrinks from 96,105 to 92,383 bytes gzipped; the engine forms a chunk of 4,403 bytes. The reading of the tokens stays in the main script, which the toast also uses.

A pull request of #204 loads the registration of the service worker on demand too, since the worker (#174) had taken the first page over the budget:

- `loadAndRegisterServiceWorker` loads `registerServiceWorker` with `import()` once the page has loaded, then registers the worker. A chunk that does not load, offline or after a deployment, leaves the app working online until the next visit, silently, as the particle engine does.
- The entry script shrinks from 83,721 to 83,529 bytes gzipped (−192); the registration forms a chunk of 374 bytes, which the worker caches with the rest of the build. The first page, the entry script and `Icon-*.js` together, measures 97,296 bytes, still 905 over the budget: #263 lightens `Icon-*.js` and adds the measure to the CI.

A pull request of #263 takes Immer out of the main script, with slices written without `createSlice`, and makes the CI fail above the budget ([decision 0027](0027-write-the-slices-without-immer.md)): `Icon-*.js` shrinks from 13,767 to 9,321 bytes gzipped, and the first page to 92,952.

## Consequences

- The Content-Security-Policy stays as strict as today; `connect-src`, which `default-src 'self'` covers, allows the WebSocket of a session on the same origin. WebKit, the engine of Safari, accepts it too (Q19): the session specs passed in Playwright WebKit against the https preview of #255, its `wss:` WebSocket included, so the policy names no `wss:` source.
- The bundle size and Lighthouse figures of [`docs/evolution.md`](../evolution.md) are measured again after the redesign.
