# 0027. Write the slices without Immer, and measure the script budget in the CI

- Date: 2026-12-08
- Status: Accepted, and confirmed for the owner on the deviation #273

## Context

The first page has a script budget of 96,391 bytes gzipped ([decision 0019](0019-organize-the-app-by-feature-and-self-host-the-fonts.md)). Since J134 of [`ECARTS.md`](../design/refonte-neon/ECARTS.md), it counts the entry script and the chunk that the page preloads, `Icon-*.js`; the decision of issue #263 settled that this method counts and that the budget does not rise. On `d0f0881`, the two scripts weighed 97,296 bytes, 905 over the budget, before the accounts of T11a (#116, about +1,841) and the history of T10b (#235, about +941). Nothing measured the budget in the CI.

`Icon-*.js` takes its name from the smallest module in it, `src/components/Icon/Icon.tsx`. It is the chunk that Rolldown makes of the modules that the entry script shares with the chunks loaded on demand, and it holds no icon paths. Mapped with the source maps of the build, its 13,767 bytes were mostly Redux Toolkit (4,466 alone), Immer (3,720), React (2,951), Redux (1,172) and React Redux (1,119). Immer comes in with `createSlice` only, which every slice used: Rolldown drops it as soon as no module imports `createSlice`, `createReducer` or another export built on Immer. A bundle of `configureStore`, `createListenerMiddleware` and `createAction` measured 4,050 bytes without `createSlice` and 8,954 bytes with it.

## Decision

- The slices are made with [`createPlainSlice`](../../src/utils/createPlainSlice/createPlainSlice.ts), a function of this repository that keeps the shape of `createSlice`: its name, its `<name>/<key>` action types, its action creators (made with `createAction`, typed as those of `createSlice`), its `prepare` callbacks and its `extraReducers`, written with `addCase` and `addMatcher`. Each reducer returns the next state instead of changing a draft: TypeScript refuses a reducer that returns nothing, and the state it receives is `Readonly`. [`mergeState`](../../src/utils/createPlainSlice/utils.ts) changes a few fields and gives back the same state when they already have their values, as an assignment to a draft did, so that no selector sees a change.
- ESLint refuses in `src/` the exports of Redux Toolkit that bring Immer back (`createSlice`, `createReducer`, `current` and the others), and `immer` itself, with a message that points to `createPlainSlice`. Their types stay allowed.
- `pnpm check:budget`, which the CI runs after the build, reads `build/index.html`, gzips each `<script src>` and `<link rel="modulepreload">` it names with the zlib of Node.js at level 6, and fails when they weigh more than the budget together. It writes the sizes in the log and in the summary of the job. Its budget sits in [`scripts/script-budget/constants.mjs`](../../scripts/script-budget/constants.mjs).

## Alternatives considered

- Keeping only the icons used, or loading those of the secondary screens on demand, as the decision of #263 suggested: the chunk holds no icon paths, so there was nothing to gain there.
- Another minifier: the same two scripts, minified by esbuild, weighed 99,898 bytes, and by Terser 97,634, against 97,296 with Oxc, the minifier of Vite 8.
- One script instead of two, the shared modules kept in the entry: the two files gzipped as one weighed 96,961 bytes, 335 less, which is not enough for T11a and T10b.
- Loading more features on demand, such as the planning of the effects: about 5 kB to gain, but the effects of the first key presses would wait for a chunk.
- Raising the budget: the decision of #263 refused it.

## Consequences

- The first page drops from 97,296 to 92,952 bytes, as `gzip -c` counts them (92,917 by the measure of the CI, which leaves out the name of the file that `gzip -c` writes): the entry script grows by 102 bytes, and `Icon-*.js` shrinks from 13,767 to 9,321. With T10b, merged since, it weighs 93,529 bytes (93,494 by the CI), 2,897 under the budget; T11a, about 1,841 more, should leave about 1,050.
- A slice that a branch adds with `createSlice`, such as the account slice of T11a, fails the lint, and would bring Immer back, about 4.9 kB: it is written with `createPlainSlice`.
- The reducers are a little longer, with spreads instead of assignments, and a change made to a state in place is no longer caught by Immer: the `Readonly` type, the tests, and the immutability check that Redux Toolkit runs in development and in the tests catch it instead.
- Decision [0004](0004-move-to-redux-toolkit.md) keeps Redux Toolkit, its store and its listener middleware: only `createSlice` goes.
