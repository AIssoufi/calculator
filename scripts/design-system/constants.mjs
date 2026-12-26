/** The design tokens of the app, the only copy that the scripts and the tests read. */
export const TOKENS_STYLESHEET = 'src/styles/tokens.css';

/** Folder of the app, whose stylesheets and inline styles the check reads. */
export const SOURCE_DIRECTORY = 'src';

/** Pages outside `SOURCE_DIRECTORY` whose style blocks and attributes the check reads. */
export const PAGE_FILES = Object.freeze(['index.html', '404.html', '503.html']);

/** Extension of the stylesheets of the app, which the check reads as CSS. */
export const STYLESHEET_EXTENSION = '.css';

/** Extensions of the scripts of the app, whose inline styles the check reads. */
export const SCRIPT_EXTENSIONS = Object.freeze(['.ts', '.tsx']);

/** Tests of the app: what they render is not shipped. */
export const SPEC_FILE_PATTERN = /\.spec\.tsx?$/;

/**
 * Tokens whose values a media query may repeat, since it cannot read a variable.
 */
export const BREAKPOINT_TOKENS = Object.freeze([
  'bp-compact',
  'bp-wide',
  'bp-short',
  'bp-tall',
  'bp-tall-phone',
  'bp-shared-card',
  'bp-session-header'
]);

/**
 * @typedef {object} ContainerWidthException
 * @property {string} path - Path of the only stylesheet that may write the widths.
 * @property {readonly string[]} widths - The widths, as written in its container queries.
 * @property {string} decision - Decision of the designer that gives them.
 */

/**
 * Widths of a component that its own container queries may write by hand, since a query cannot read
 * a variable and no breakpoint token holds them. Each one comes from a decision of the designer,
 * which names the component: the check still refuses it in every other file, and in a media query.
 *
 * @type {readonly ContainerWidthException[]}
 */
export const CONTAINER_WIDTH_EXCEPTIONS = Object.freeze([
  Object.freeze({
    path: 'src/features/session/SessionPage/LostConnectionBanner/LostConnectionBanner.css',
    widths: Object.freeze(['424px', '272px']),
    decision: '#450'
  })
]);

/**
 * @typedef {object} LegacyFile
 * @property {string} path - Path of the file from the root of the repository.
 * @property {string} ticket - Ticket of the redesign that rewrites it on the tokens.
 */

/**
 * Files written before the neon redesign, which still hold values written by hand: the check allows
 * them until the ticket that rewrites each one, which takes it off this list. #113 emptied it with
 * the last of them, the former `public/404.html`: every file of the app now takes its values from
 * the tokens. The check fails on a listed file that holds no such value any more, so that the list
 * only shrinks.
 *
 * @type {readonly LegacyFile[]}
 */
export const LEGACY_FILES = Object.freeze([]);
