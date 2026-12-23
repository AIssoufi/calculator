/**
 * Most bytes, gzipped, of the scripts that the first page loads before the calculator can be used:
 * the script budget of the redesign (decision 0019), which counts the entry script and the chunks
 * that the page preloads and which the decision of issue #263 keeps (decision 0027). Raise it only
 * with a deviation issue, which gives the new measure and its reason.
 */
export const FIRST_PAGE_SCRIPT_BUDGET_BYTES = 96_391;

/** Folder of the build of the app, from the root of the repository. */
export const BUILD_DIRECTORY = 'build';

/** The first page in the build, whose scripts the budget counts. */
export const FIRST_PAGE_FILE_PATH = 'index.html';

/**
 * Compression level of the measure: the default of zlib and of `gzip`. Node's zlib gives the same
 * bytes on every machine; `gzip -c` adds the name of the file to them, about 18 B per file.
 */
export const GZIP_LEVEL = 6;

/** The `rel` of a `<link>` that makes the page download a module before it runs. */
export const MODULE_PRELOAD_REL = 'modulepreload';
