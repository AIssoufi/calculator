// Refuses the colors, lengths and durations written by hand in the styles of the app, outside
// src/styles/tokens.css: every such value comes from a token (design system README). It reads the
// stylesheets of src/, the inline styles of its components, and the styles of the pages, and
// allows the legacy files of LEGACY_FILES until the ticket that rewrites each one. `pnpm test`
// runs it on the repository through hard-coded-values.spec.mjs.
// Usage: node scripts/design-system/check-hard-coded-values.mjs
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  BREAKPOINT_TOKENS,
  CONTAINER_WIDTH_EXCEPTIONS,
  LEGACY_FILES,
  PAGE_FILES,
  SCRIPT_EXTENSIONS,
  SOURCE_DIRECTORY,
  SPEC_FILE_PATTERN,
  STYLESHEET_EXTENSION,
  TOKENS_STYLESHEET
} from './constants.mjs';
import { findHardCodedValuesInCss, lineOf } from './utils/css.mjs';
import { findHardCodedValuesInHtml } from './utils/html.mjs';
import { findHardCodedValuesInScript } from './utils/scripts.mjs';

/** Extension of the pages. */
const PAGE_EXTENSION = '.html';

/** Exit codes of the command: a value or a legacy entry to fix fails it. */
const SUCCESS_EXIT_CODE = 0;
const FAILURE_EXIT_CODE = 1;

/**
 * @typedef {object} Violation
 * @property {string} path - File of the value, from the root that was checked.
 * @property {number} line - Line of the value, counted from 1.
 * @property {string} text - The value as written.
 * @property {string} reason - Why it is refused.
 */

/**
 * @typedef {object} CheckResult
 * @property {Violation[]} violations - Values written by hand in files outside the legacy list.
 * @property {Violation[]} legacyViolations - Values written by hand in the legacy files, allowed.
 * @property {string[]} cleanLegacyFiles - Legacy files that hold no such value any more, to take
 * off the list.
 * @property {string[]} missingLegacyFiles - Legacy files that do not exist, to take off the list.
 */

/**
 * Reads the values of the breakpoint tokens in a stylesheet of tokens, such as `600px` for
 * `--bp-compact: 600px;`.
 *
 * @param {string} css - The stylesheet of the tokens.
 * @returns {string[]} The value of each token of `BREAKPOINT_TOKENS`, in its order.
 * @throws {Error} When a breakpoint token is missing.
 */
export const readBreakpoints = css =>
  BREAKPOINT_TOKENS.map(token => {
    const declaration = new RegExp(`--${token}\\s*:\\s*([^;]+);`).exec(String(css ?? ''));

    if (!declaration) {
      throw new Error(`The tokens declare no --${token}`);
    }

    return declaration[1].trim();
  });

/**
 * Tells whether a file of the app is one that the check reads: a stylesheet other than the
 * tokens, or a script that is not a test.
 *
 * @param {string} path - Path of the file, with `/` separators, from the root.
 */
const isCheckedSourceFile = path => {
  const isStylesheet = path.endsWith(STYLESHEET_EXTENSION) && path !== TOKENS_STYLESHEET;
  const isScript =
    SCRIPT_EXTENSIONS.some(extension => path.endsWith(extension)) && !SPEC_FILE_PATTERN.test(path);

  return isStylesheet || isScript;
};

/**
 * Lists the files that the check reads under a root: the stylesheets and scripts of `src/`, and
 * the pages of `PAGE_FILES` that exist.
 *
 * @param {string} rootDirectory - Root of the repository, or of a fixture.
 * @returns {string[]} Their paths from the root, with `/` separators, sorted.
 */
export const listCheckedFiles = rootDirectory => {
  const sourceDirectory = join(rootDirectory, SOURCE_DIRECTORY);
  const sourceFiles = existsSync(sourceDirectory)
    ? readdirSync(sourceDirectory, { recursive: true, withFileTypes: true })
        .filter(entry => entry.isFile())
        .map(entry =>
          relative(rootDirectory, join(entry.parentPath, entry.name)).split(sep).join('/')
        )
        .filter(isCheckedSourceFile)
    : [];
  const pageFiles = PAGE_FILES.filter(path => existsSync(join(rootDirectory, path)));

  return [...sourceFiles, ...pageFiles].sort();
};

/**
 * Gives the widths that the container queries of a file may write by hand.
 *
 * @param {string} path - Path of the file, with `/` separators, from the root.
 * @returns {readonly string[]} The widths of `CONTAINER_WIDTH_EXCEPTIONS`, none for another file.
 */
const getContainerWidths = path =>
  CONTAINER_WIDTH_EXCEPTIONS.find(exception => exception.path === path)?.widths ?? [];

/**
 * Finds the values written by hand in one file, read as a page, a stylesheet or a script by its
 * extension.
 *
 * @param {{ path: string, content: string, breakpoints: string[] }} params - Path of the file,
 * its content, and the values of the breakpoint tokens.
 * @returns {import('./utils/values.mjs').HardCodedValue[]} The values found.
 */
export const findHardCodedValuesInFile = ({ path, content, breakpoints }) => {
  if (path.endsWith(PAGE_EXTENSION)) {
    return findHardCodedValuesInHtml({ html: content, breakpoints });
  }

  if (path.endsWith(STYLESHEET_EXTENSION)) {
    return findHardCodedValuesInCss({
      css: content,
      breakpoints,
      containerWidths: getContainerWidths(path)
    });
  }

  return findHardCodedValuesInScript({ source: content, fileName: path });
};

/**
 * Checks the files of a root against the rule of the tokens.
 *
 * @param {{ rootDirectory: string, legacyFiles?: readonly import('./constants.mjs').LegacyFile[] }}
 * params - Root of the repository, or of a fixture, and the legacy files that it allows.
 * @returns {CheckResult} The values refused, those allowed in the legacy files, and the entries of
 * the legacy list to remove.
 * @throws {Error} When the tokens of the root declare no breakpoint token.
 */
export const checkHardCodedValues = ({ rootDirectory, legacyFiles = LEGACY_FILES }) => {
  const breakpoints = readBreakpoints(readFileSync(join(rootDirectory, TOKENS_STYLESHEET), 'utf8'));
  const legacyPaths = legacyFiles.map(({ path }) => path);
  const isLegacyPath = path => legacyPaths.includes(path);
  const isPresent = path => existsSync(join(rootDirectory, path));
  const allViolations = listCheckedFiles(rootDirectory).flatMap(path => {
    const content = readFileSync(join(rootDirectory, path), 'utf8');

    return findHardCodedValuesInFile({ path, content, breakpoints }).map(
      ({ index, text, reason }) => ({
        path,
        line: lineOf({ text: content, index }),
        text,
        reason
      })
    );
  });
  const legacyViolations = allViolations.filter(({ path }) => isLegacyPath(path));
  const hasLegacyViolation = path => legacyViolations.some(violation => violation.path === path);
  const isCleanLegacyFile = path => isPresent(path) && !hasLegacyViolation(path);

  return {
    violations: allViolations.filter(({ path }) => !isLegacyPath(path)),
    legacyViolations,
    cleanLegacyFiles: legacyPaths.filter(isCleanLegacyFile),
    missingLegacyFiles: legacyPaths.filter(path => !isPresent(path))
  };
};

/**
 * Writes a refused value as a line of the report, which editors turn into a link.
 *
 * @param {Violation} violation - The value.
 * @returns {string} Such as `src/a.css:3: #fff, a color written by hand`.
 */
export const formatViolation = ({ path, line, text, reason }) =>
  `${path}:${line}: ${text}, ${reason}`;

const isRunDirectly = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isRunDirectly) {
  const { violations, legacyViolations, cleanLegacyFiles, missingLegacyFiles } =
    checkHardCodedValues({ rootDirectory: '.' });

  for (const violation of violations) {
    console.error(formatViolation(violation));
  }

  for (const path of cleanLegacyFiles) {
    console.error(`${path}: take it off LEGACY_FILES, it holds no value written by hand any more`);
  }

  for (const path of missingLegacyFiles) {
    console.error(`${path}: take it off LEGACY_FILES, the file no longer exists`);
  }

  const failureCount = violations.length + cleanLegacyFiles.length + missingLegacyFiles.length;
  const hasFailures = failureCount > 0;

  console.log(
    `${violations.length} values written by hand, ${legacyViolations.length} more allowed in ` +
      `${LEGACY_FILES.length} legacy files`
  );
  process.exitCode = hasFailures ? FAILURE_EXIT_CODE : SUCCESS_EXIT_CODE;
}
