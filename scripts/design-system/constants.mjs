/** The design tokens of the app, a byte-identical copy of those of the design handoff. */
export const TOKENS_STYLESHEET = 'src/styles/tokens.css';

/** The tokens of the design handoff, which `TOKENS_STYLESHEET` copies. */
export const HANDOFF_TOKENS_STYLESHEET = 'docs/design/refonte-neon/design-system/tokens.css';

/** Folder of the app, whose stylesheets and inline styles the check reads. */
export const SOURCE_DIRECTORY = 'src';

/** Pages outside `SOURCE_DIRECTORY` whose style blocks and attributes the check reads. */
export const PAGE_FILES = Object.freeze(['index.html', 'public/404.html']);

/** Extension of the stylesheets of the app, which the check reads as CSS. */
export const STYLESHEET_EXTENSION = '.css';

/** Extensions of the scripts of the app, whose inline styles the check reads. */
export const SCRIPT_EXTENSIONS = Object.freeze(['.ts', '.tsx']);

/** Tests of the app: what they render is not shipped. */
export const SPEC_FILE_PATTERN = /\.spec\.tsx?$/;

/**
 * Tokens whose values a media query may repeat, since it cannot read a variable (journal J1 of
 * `docs/design/refonte-neon/ECARTS.md`).
 */
export const BREAKPOINT_TOKENS = Object.freeze(['bp-compact', 'bp-wide', 'bp-short']);

/**
 * @typedef {object} LegacyFile
 * @property {string} path - Path of the file from the root of the repository.
 * @property {string} ticket - Ticket of the redesign that rewrites it on the tokens.
 */

/**
 * Files written before the neon redesign, which still hold values written by hand: the check
 * allows them until the ticket that rewrites each one, which takes it off this list. T8, the last
 * of them, empties it. The check fails on a listed file that holds no such value any more, so that
 * the list only shrinks.
 *
 * @type {readonly LegacyFile[]}
 */
export const LEGACY_FILES = Object.freeze([
  { path: 'src/app/App/App.css', ticket: 'T2 (#108)' },
  { path: 'src/features/calculator/Calculator/Author/Author.css', ticket: 'T2 (#108)' },
  { path: 'src/features/calculator/Calculator/Author/Author.tsx', ticket: 'T2 (#108)' },
  { path: 'src/features/calculator/Calculator/Calculator.css', ticket: 'T2 (#108)' },
  {
    path: 'src/features/calculator/Calculator/KeyPad/FunctionPad/FunctionPad.css',
    ticket: 'T2 (#108)'
  },
  {
    path: 'src/features/calculator/Calculator/KeyPad/NumberPad/NumberPad.css',
    ticket: 'T2 (#108)'
  },
  {
    path: 'src/features/calculator/Calculator/KeyPad/OperatorPad/OperatorPad.css',
    ticket: 'T2 (#108)'
  },
  {
    path: 'src/features/calculator/Calculator/KeyPad/shared/Button/Button.css',
    ticket: 'T2 (#108)'
  },
  { path: 'src/features/calculator/Calculator/Screen/Screen.css', ticket: 'T2 (#108)' },
  { path: 'public/404.html', ticket: 'T8 (#113)' }
]);
