import eslintReact from '@eslint-react/eslint-plugin';
import js from '@eslint/js';
import prettier from 'eslint-config-prettier/flat';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/** TypeScript files of the app, the specs included. */
const APP_FILES = ['src/**/*.{ts,tsx}'];

/** TypeScript files of the end-to-end tests of the production build. */
const E2E_FILES = ['e2e/**/*.ts'];

/** TypeScript files of the Cloudflare Worker, the specs included. */
const WORKER_FILES = ['worker/**/*.ts'];

/**
 * The @eslint-react rules that port a rule of eslint-plugin-react-hooks, such as
 * `rules-of-hooks` or `exhaustive-deps`: turned off, since the plugin of the React team keeps
 * checking the hooks, so that each problem is reported once.
 */
const RULES_CHECKED_BY_REACT_HOOKS = Object.fromEntries(
  Object.keys(eslintReact.rules)
    .filter(name => name in reactHooks.rules)
    .map(name => [`@eslint-react/${name}`, 'off'])
);

/**
 * The @eslint-react rules that replace a rule of the recommended set of eslint-plugin-react, which
 * this project used until ESLint 10, but that the recommended set of @eslint-react leaves out or
 * only warns about: errors, as before. The other rules of that set have an @eslint-react rule in
 * its recommended set, or TypeScript reports the same mistakes (decision 0020).
 */
const RULES_OF_ESLINT_PLUGIN_REACT = {
  // react/display-name
  '@eslint-react/no-missing-component-display-name': 'error',
  // react/jsx-no-comment-textnodes
  '@eslint-react/jsx-no-comment-textnodes': 'error',
  // react/jsx-no-target-blank
  '@eslint-react/dom-no-unsafe-target-blank': 'error',
  // react/no-children-prop
  '@eslint-react/jsx-no-children-prop': 'error',
  // react/no-unknown-property
  '@eslint-react/dom-no-unknown-property': 'error'
};

/**
 * Why the app may not import Immer: the budget of the first page (issue #263) leaves no room for
 * the 4.9 kB gzipped that Immer and `createSlice` add to the main script.
 */
const IMMER_MESSAGE =
  'Immer would go back into the main script, over its budget (#263): use createPlainSlice and ' +
  'mergeState of src/utils/createPlainSlice, whose reducers return the next state.';

/**
 * The exports of Redux Toolkit that bring Immer into the bundle, which the app may not import;
 * their types stay allowed, since they weigh nothing.
 */
const IMMER_IMPORTS = {
  paths: [
    {
      name: '@reduxjs/toolkit',
      importNames: [
        'buildCreateSlice',
        'createDraftSafeSelector',
        'createEntityAdapter',
        'createNextState',
        'createReducer',
        'createSlice',
        'current',
        'freeze',
        'isDraft',
        'original'
      ],
      message: IMMER_MESSAGE,
      allowTypeImports: true
    },
    { name: 'immer', message: IMMER_MESSAGE, allowTypeImports: true }
  ]
};

/**
 * ESLint checks the code of the repository: the recommended rules everywhere, plus the
 * typescript-eslint rules for the app, its end-to-end tests and the Worker, which are written in
 * TypeScript, and the React rules of @eslint-react and the Rules of Hooks of
 * eslint-plugin-react-hooks for the app. The app runs in the browser; its specs also get the Vitest
 * globals. The end-to-end tests, which Playwright runs, and the configuration files and the commit
 * tooling, still in JavaScript, run in Node.js. The Worker runs on Cloudflare, with the globals of
 * a service worker, and its specs in Node.js. eslint-config-prettier comes last: it turns off the
 * rules that only check the layout, which Prettier owns.
 */
export default [
  // The builds, and the design handoff, which holds a reference script for the browser, not code
  // of the app.
  { ignores: ['build/', 'build-worker/', '.wrangler/', 'docs/design/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended.map(config => ({
    ...config,
    files: [...APP_FILES, ...E2E_FILES, ...WORKER_FILES]
  })),
  {
    files: APP_FILES,
    ...eslintReact.configs['recommended-typescript'],
    languageOptions: {
      ...eslintReact.configs['recommended-typescript'].languageOptions,
      globals: globals.browser
    }
  },
  {
    files: APP_FILES,
    ...reactHooks.configs.flat.recommended
  },
  {
    files: APP_FILES,
    rules: {
      ...RULES_CHECKED_BY_REACT_HOOKS,
      ...RULES_OF_ESLINT_PLUGIN_REACT,
      '@typescript-eslint/no-restricted-imports': ['error', IMMER_IMPORTS]
    }
  },
  {
    files: ['src/**/*.spec.{ts,tsx}'],
    languageOptions: { globals: globals.vitest }
  },
  {
    files: [...E2E_FILES, '*.{js,mjs}', 'scripts/**/*.mjs'],
    languageOptions: { globals: globals.node }
  },
  // A function of the README capture that Playwright runs in the browser.
  {
    files: ['scripts/readme/browser-frame.mjs'],
    languageOptions: { globals: globals.browser }
  },
  {
    files: WORKER_FILES,
    languageOptions: { globals: globals.serviceworker }
  },
  {
    files: ['worker/**/*.spec.ts'],
    languageOptions: { globals: { ...globals.node, ...globals.vitest } }
  },
  prettier
];
