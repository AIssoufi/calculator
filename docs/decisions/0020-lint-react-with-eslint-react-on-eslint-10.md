# 0020. Lint React with @eslint-react, on ESLint 10

- Date: 2026-12-08
- Status: Accepted

## Context

The flat config of [0008](0008-move-to-vite.md) ran on ESLint 9. ESLint 10.0.0 came out on 2026-02-06, and npm now marks ESLint 9.39.5, its last release, "no longer supported". The move to ESLint 10 was blocked by `eslint-plugin-react`, which checked the React rules: its last release, 7.37.5 of 2025-04-03, declares the peer range `^3 || ^4 || ^5 || ^6 || ^7 || ^8 || ^9.7`, so pnpm warns about it on ESLint 10. The other lint packages accept ESLint 10: `eslint-plugin-react-hooks` 7.1.1, typescript-eslint 8.74 and `eslint-config-prettier` 10.1.

## Decision

The pull request of #22:

- moves `eslint` to 10.16 and `@eslint/js` to 10.0.1, their latest 10.x releases;
- replaces `eslint-plugin-react` with [`@eslint-react/eslint-plugin`](https://eslint-react.xyz/) 5.30, whose peer range accepts any ESLint, and applies its `recommended-typescript` set to `src/`, as [`eslint.config.js`](../../eslint.config.js) applied the recommended set of `eslint-plugin-react`;
- keeps `eslint-plugin-react-hooks`, the plugin of the React team, for the Rules of Hooks and the rules of the React Compiler, so its 16 rules are those of before. The 12 rules of @eslint-react that port one of its rules, such as `rules-of-hooks`, are off, so a problem is reported once;
- turns on, as errors, the 5 rules of @eslint-react that replace a former rule but that its recommended set leaves out or only warns about;
- drops what only `eslint-plugin-react` read: the `react.version` setting, the `jsx-runtime` set and the `react/prop-types` override;
- moves `minimatch`, which ESLint 10 and typescript-eslint use, from 11.0.9 to 11.0.10 in the lockfile, which fixes the low advisory GHSA-3924-r96c-gp9w that `pnpm audit` reported on `master`.

Each of the 18 rules that `eslint-plugin-react` applied is still checked, by @eslint-react or by TypeScript, which `pnpm typecheck` runs in the CI. A throwaway file of `src/` that broke each rule once gave these reports:

| Rule of `eslint-plugin-react` | Checked now by                                                                                                                                                     |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `display-name`                | `@eslint-react/no-missing-component-display-name`, turned on                                                                                                       |
| `jsx-key`                     | `@eslint-react/no-missing-key`                                                                                                                                     |
| `jsx-no-comment-textnodes`    | `@eslint-react/jsx-no-comment-textnodes`, raised from warning to error                                                                                             |
| `jsx-no-duplicate-props`      | TypeScript (TS17001)                                                                                                                                               |
| `jsx-no-target-blank`         | `@eslint-react/dom-no-unsafe-target-blank`, turned on                                                                                                              |
| `jsx-no-undef`                | TypeScript (TS2304)                                                                                                                                                |
| `jsx-uses-vars`               | no rule needed: the scope analysis of typescript-eslint counts a component used in JSX as used, so `@typescript-eslint/no-unused-vars` only reports unused imports |
| `no-children-prop`            | `@eslint-react/jsx-no-children-prop`, raised from warning to error                                                                                                 |
| `no-danger-with-children`     | `@eslint-react/dom-no-dangerously-set-innerhtml-with-children`                                                                                                     |
| `no-deprecated`               | `@eslint-react/dom-no-render`, `dom-no-find-dom-node`, `no-component-will-mount` and the other deprecated APIs; TypeScript (TS2305) for the APIs React 19 removed  |
| `no-direct-mutation-state`    | `@eslint-react/no-direct-mutation-state`                                                                                                                           |
| `no-find-dom-node`            | `@eslint-react/dom-no-find-dom-node`                                                                                                                               |
| `no-is-mounted`               | TypeScript (TS2339): the types of React 19 have no `isMounted`                                                                                                     |
| `no-render-return-value`      | `@eslint-react/dom-no-render-return-value`                                                                                                                         |
| `no-string-refs`              | TypeScript (TS2322): a string is not a ref in the types of React 19                                                                                                |
| `no-unescaped-entities`       | the parser and TypeScript (TS1382) for `>` and `}`; a straight `'` or `"` in a JSX text is no longer reported                                                      |
| `no-unknown-property`         | `@eslint-react/dom-no-unknown-property`, turned on, and TypeScript (TS2322)                                                                                        |
| `require-render-return`       | TypeScript (TS2416)                                                                                                                                                |

## Alternatives considered

- Waiting for a release of `eslint-plugin-react` that accepts ESLint 10: none came in the ten months since ESLint 10.0.0, and the project would stay on an ESLint that gets no fixes, security ones included.
- Keeping `eslint-plugin-react` on ESLint 10 and silencing its peer range with the `peerDependencyRules` of pnpm: the warning would be gone, but nothing would say whether the plugin works with ESLint 10, which removed the old methods of the rule context.
- Letting @eslint-react check the hooks too and dropping `eslint-plugin-react-hooks`: one plugin less, but its ports lack 4 of the 16 rules of the React team (`config`, `gating`, `incompatible-library` and `preserve-manual-memoization`), and the ticket asked for the same hooks rules.

## Consequences

- An app file of `src/` gets 143 rules where it got 99: the 59 rules of @eslint-react, the 18 rules of `eslint-plugin-react` gone, and 3 rules that ESLint 10 adds to its recommended set (`no-unassigned-vars`, `no-useless-assignment` and `preserve-caught-error`), which the code already followed.
- The only new report is a warning of `@eslint-react/no-unnecessary-use-prefix` on `useSheetDrag`, which calls no hook: the lint passes, and the rename waits for an answer (écart CALC-22-E3 in [`docs/deviations/CALC-22.md`](../deviations/CALC-22.md)). Since [#184](https://github.com/AIssoufi/calculator/issues/184), it is a plain function, `createSheetDragHandler` of `src/utils/sheetDrag/`, and the lint reports nothing.
- The lockfile holds 376 packages where it held 482: 145 left it, about a hundred of them polyfills of the ECMAScript built-ins that `eslint-plugin-react` pulled, such as `es-abstract` and `array-includes`, and 39 came in, mostly the packages of @eslint-react and of ESLint 10.
- Measured on 2026-12-08 with the method of the [introduction of `docs/evolution.md`](../evolution.md#evolution), `9b264f6` against this change (medians of 3 runs in alternation): the clean install takes 0.7 s before and 0.6 s after, and `pnpm lint` 3.2 s and 3.1 s. The build is the same file, byte for byte, and the same 2,657 tests pass.
- TypeScript stays on 6.0: typescript-eslint 8.75.0, of 2026-12-07, still accepts TypeScript below 6.1 only, and @eslint-react builds on its packages. #22 stays open for TypeScript 7 (écart CALC-22-E2).
