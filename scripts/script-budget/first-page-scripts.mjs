import { MODULE_PRELOAD_REL } from './constants.mjs';

/** Matches each opening `<script>` or `<link>` tag of a page, with its attributes. */
const TAG_PATTERN = /<(script|link)\b([^>]*)>/gi;

/** Matches each attribute of a tag, with a double-quoted, single-quoted or bare value, or none. */
const ATTRIBUTE_PATTERN = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;

/** Origin that the URLs of the page resolve against: a file of another origin is not measured. */
const PAGE_ORIGIN = 'https://first-page.invalid';

/** Separators of the tokens of a `rel` attribute. */
const REL_SEPARATOR_PATTERN = /\s+/;

/** Locale of the numbers of the report, grouped by thousands with commas. */
const REPORT_LOCALE = 'en-US';

/**
 * @typedef {object} ScriptMeasure
 * @property {string} path - Path of the script from the root of the build.
 * @property {number} gzipBytes - Its size gzipped, in bytes.
 */

/**
 * @typedef {object} BudgetReportParams
 * @property {ScriptMeasure[]} measures - Size of each script of the first page.
 * @property {number} budgetBytes - Most bytes, gzipped, that the scripts may weigh together.
 */

/**
 * Reads the attributes of a tag, by their name in lower case.
 *
 * @param {string} source - Text of the tag between its name and its `>`.
 * @returns {Map<string, string>} The value of each attribute; `''` for an attribute without one.
 * @example
 * readAttributes(' rel="modulepreload" crossorigin href=/a.js'); // rel, crossorigin and href
 */
export const readAttributes = source => {
  const attributes = new Map();

  for (const [, name, doubleQuoted, singleQuoted, bare] of source.matchAll(ATTRIBUTE_PATTERN)) {
    attributes.set(name.toLowerCase(), doubleQuoted ?? singleQuoted ?? bare ?? '');
  }

  return attributes;
};

/**
 * Decodes the escapes of the path of a URL, such as `%20`.
 *
 * @param {string} pathname - Path of a URL, as `URL` gives it.
 * @returns {string} The path decoded, or as it is when an escape is malformed.
 */
const decodePathname = pathname => {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname;
  }
};

/**
 * Gives the path from the root of the build of a URL of the page, without its query or its hash.
 *
 * @param {string} url - URL that the page names, such as `/assets/index-Cun39bd4.js`.
 * @returns {string | null} The path, such as `assets/index-Cun39bd4.js`, or `null` for a URL of
 * another origin, or one that names no file.
 * @example
 * toBuildPath('/assets/index-Cun39bd4.js?v=1'); // 'assets/index-Cun39bd4.js'
 * toBuildPath('https://cdn.example.com/a.js'); // null
 */
export const toBuildPath = url => {
  if (!URL.canParse(url, PAGE_ORIGIN)) {
    return null;
  }

  const { origin, pathname } = new URL(url, PAGE_ORIGIN);
  const isOtherOrigin = origin !== PAGE_ORIGIN;
  const buildPath = decodePathname(pathname).slice(1);

  if (isOtherOrigin || buildPath === '') {
    return null;
  }

  return buildPath;
};

/**
 * Gives the URL of the script that a tag makes the page load before the calculator can be used: the
 * `src` of a `<script>`, or the `href` of a `<link rel="modulepreload">`.
 *
 * @param {object} tag - A tag of the page.
 * @param {string} tag.name - Its name, in any case.
 * @param {Map<string, string>} tag.attributes - Its attributes.
 * @returns {string | undefined} The URL, or `undefined` for a tag that loads no script.
 */
const readScriptUrl = ({ name, attributes }) => {
  if (name.toLowerCase() === 'script') {
    return attributes.get('src') || undefined;
  }

  const relTokens = (attributes.get('rel') ?? '').toLowerCase().split(REL_SEPARATOR_PATTERN);

  return relTokens.includes(MODULE_PRELOAD_REL) ? attributes.get('href') || undefined : undefined;
};

/**
 * Lists the scripts that the first page loads before the calculator can be used, as the budget
 * counts them (decision 0027): each `<script src>` and each `<link rel="modulepreload">` of the
 * build. The chunks that the app imports on demand are left out, as are the scripts of another
 * origin and the inline ones.
 *
 * @param {string} html - The page, as the build writes it.
 * @returns {string[]} The path of each script from the root of the build, once, in page order.
 * @example
 * listFirstPageScripts('<script type="module" src="/assets/index-a.js"></script>');
 * // ['assets/index-a.js']
 */
export const listFirstPageScripts = html => {
  const paths = new Set();

  for (const [, name, source] of html.matchAll(TAG_PATTERN)) {
    const url = readScriptUrl({ name, attributes: readAttributes(source) });
    const buildPath = url === undefined ? null : toBuildPath(url);

    if (buildPath !== null) {
      paths.add(buildPath);
    }
  }

  return [...paths];
};

/**
 * Adds up the sizes of the scripts.
 *
 * @param {ScriptMeasure[]} measures - Size of each script.
 * @returns {number} Their total, in bytes; 0 for none.
 */
export const sumGzipBytes = measures =>
  measures.reduce((total, { gzipBytes }) => total + gzipBytes, 0);

/**
 * Writes a number of bytes for the report.
 *
 * @param {number} bytes - Number of bytes.
 * @returns {string} The number grouped by thousands, with its unit, such as `96,391 B`.
 */
const formatBytes = bytes => `${bytes.toLocaleString(REPORT_LOCALE)} B`;

/**
 * Writes the verdict of the measure: how far under or over the budget the scripts are.
 *
 * @param {BudgetReportParams} params - Measures and budget.
 * @returns {string} The total, the budget and the margin or the excess.
 */
const formatVerdict = ({ measures, budgetBytes }) => {
  const totalBytes = sumGzipBytes(measures);
  const marginBytes = budgetBytes - totalBytes;
  const isOverBudget = marginBytes < 0;
  const position = isOverBudget
    ? `${formatBytes(-marginBytes)} over it`
    : `${formatBytes(marginBytes)} under it`;

  return `${formatBytes(totalBytes)} in all, for a budget of ${formatBytes(budgetBytes)}: ${position}`;
};

/**
 * Writes the measure for the log of the CI: each script, then the total against the budget.
 *
 * @param {BudgetReportParams} params - Measures and budget.
 * @returns {string} The report, one line per script, then the verdict.
 */
export const formatBudgetReport = ({ measures, budgetBytes }) => {
  const lines = measures.map(
    ({ path, gzipBytes }) => `${formatBytes(gzipBytes).padStart(10)}  ${path}`
  );

  return [
    'Scripts of the first page, gzipped (budget of #263):',
    ...lines,
    formatVerdict({ measures, budgetBytes })
  ].join('\n');
};

/**
 * Writes the measure as Markdown, for the summary of the job that the pull request links to.
 *
 * @param {BudgetReportParams} params - Measures and budget.
 * @returns {string} A table of the scripts, then the verdict.
 */
export const formatBudgetSummary = ({ measures, budgetBytes }) => {
  const rows = measures.map(({ path, gzipBytes }) => `| \`${path}\` | ${formatBytes(gzipBytes)} |`);

  return [
    '### Scripts of the first page',
    '',
    '| Script | Gzipped |',
    '| --- | ---: |',
    ...rows,
    '',
    `${formatVerdict({ measures, budgetBytes })}.`,
    ''
  ].join('\n');
};
