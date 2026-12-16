# 0029. Check the types with TypeScript 7, and give the tools the API of TypeScript 6

- Date: 2026-12-16
- Status: Accepted

## Context

[0011](0011-move-to-typescript.md) wrote the app in TypeScript 6.0 and left TypeScript 7.0, the native port of the compiler, aside: it has no JavaScript API, and typescript-eslint did not accept it. On 2026-12-16 it still does not: typescript-eslint 8.76.0 (`latest`) and 8.76.1-alpha.13 (`canary`) declare the peer range `typescript >=4.8.4 <6.1.0`, @eslint-react builds on its packages, and the JavaScript API comes with TypeScript 7.1, still a release candidate (7.1.1-rc). #22 asked for TypeScript 7 once typescript-eslint supports it, and #183 was opened to wait for it (écart CALC-22-E2).

Besides `tsc`, several tools of the project import the `typescript` package as a library: typescript-eslint and @eslint-react, the configuration loader of commitlint (`cosmiconfig`), the checks of the values written by hand in [`scripts/design-system/`](../../scripts/design-system/), and the spec of the Wrangler configuration, [`worker/wranglerConfig.spec.ts`](../../worker/wranglerConfig.spec.ts).

## Decision

The super master decided on #183, for the owner, on 2026-12-16, not to wait for typescript-eslint: `tsc` runs TypeScript 7, and every tool that imports `typescript` gets the API of TypeScript 6, with the setup that the [announcement of TypeScript 7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/) gives for such tools. [`package.json`](../../package.json) holds two aliases:

```json
"typescript": "npm:@typescript/typescript6@^6.0.2",
"typescript7": "npm:typescript@^7.0.2"
```

- `typescript7` is TypeScript 7.0.2, whose `tsc` is the only one in `node_modules/.bin`: `pnpm typecheck` runs it on the four projects of [Development](../development.md#tests).
- `typescript` is `@typescript/typescript6` 6.0.2, a package of the TypeScript team that re-exports TypeScript 6.0.3 and names its compiler `tsc6`. The tools that import `typescript` get the API of TypeScript 6.0, inside the range of typescript-eslint, so `pnpm install` reports no unmet peer.
- The alias of TypeScript 7 is named `typescript7`, not `@typescript/native`, the name first chosen on #183: typescript-estree, the parser of typescript-eslint, declares `@typescript/native` as an optional peer, `>=7.1.0-dev.20261009.1 || >=7.1.0-beta <7.1.0-dev`, for an experimental backend that needs TypeScript 7.1. Under that name, pnpm linked TypeScript 7.0 to that peer and reported it as unmet at each install. The owner chose `typescript7`, as in the repository `issoufi.fr` ([issoufi.fr#672](https://github.com/AIssoufi/issoufi.fr/issues/672)).

To go back, set `"typescript": "~6.0.3"` again and remove `typescript7`.

## Alternatives considered

- Waiting for typescript-eslint to accept TypeScript 7: the JavaScript API comes with TypeScript 7.1, still a release candidate, and typescript-eslint must then move to it, which may take months, while the type check stays about 7 times slower.
- Moving `typescript` itself to 7.0: the package of TypeScript 7.0 exports its version and an unstable API only, so typescript-eslint, cosmiconfig and the scripts of `scripts/design-system/` could not use it, and pnpm would report the peer of typescript-eslint as unmet.
- Keeping the name `@typescript/native` and accepting TypeScript 7.0 for the optional peer of typescript-estree with the `peerDependencyRules` of pnpm: the warning goes, but one more setting has to be removed later, and typescript-estree is handed a TypeScript it cannot use.

## Consequences

- TypeScript 7 found one error that TypeScript 6 hid. The type check of the Worker reached `HTMLCanvasElement`, a type of the DOM that the Worker does not have: the Worker validates the settings of the accounts with `src/features/account/utils/settings.ts`, which reads the setting of the effects from `src/features/effects/types.ts`, which imported the types of the engine for `EffectsRuntime`. With `jsx: react-jsx`, TypeScript 6 imported `react/jsx-runtime` into every module, JSX or not, and the global types of React declare an empty `HTMLCanvasElement`; TypeScript 7 imports it into the files with JSX only. `EffectsRuntime` moved to `src/features/effects/engine/types.ts`, beside `Sparks`, and the Worker reaches no type of the DOM any more.
- The four checks of `pnpm typecheck`, run with the `tsc` and the `tsc6` of `node_modules/.bin`, take 2.3 s with TypeScript 7 against 15.7 s with TypeScript 6 (medians of 4 runs in alternation, measured on 2026-12-16 on an Intel N150 with 4 cores that other sessions loaded, with a load average of 2.6 to 3.8).
- The lint does not change: typescript-eslint and @eslint-react parse the code with TypeScript 6.0.3, as before.
- The lockfile holds 548 packages where it held 526: TypeScript 7.0.2, its native compiler in one package per platform, of which pnpm installs the one of the machine, and `@typescript/typescript6`. TypeScript 6.0.3 stays, under that package.
- `pnpm exec tsc6 --noEmit --project <project>` checks a project with TypeScript 6.0, to compare a result of both compilers.
- The aliases go once typescript-eslint and @eslint-react accept TypeScript 7: `typescript` then becomes TypeScript 7 again and `typescript7` goes. The ticket « Drop the TypeScript 6 alias once typescript-eslint supports TypeScript 7 », labelled `blocked`, waits for it.
