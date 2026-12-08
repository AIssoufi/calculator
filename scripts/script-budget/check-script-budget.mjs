// Measures the scripts that the first page of the build loads before the calculator can be used,
// gzipped, and fails above the budget of the redesign (method of J134, decision of issue #263).
// The CI runs it after the build; run it after `pnpm build` to see the measure of a change.
// Usage: pnpm check:budget
import { appendFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import {
  BUILD_DIRECTORY,
  FIRST_PAGE_FILE_PATH,
  FIRST_PAGE_SCRIPT_BUDGET_BYTES,
  GZIP_LEVEL
} from './constants.mjs';
import {
  formatBudgetReport,
  formatBudgetSummary,
  listFirstPageScripts,
  sumGzipBytes
} from './first-page-scripts.mjs';

/** Exit codes of the command: scripts over the budget, or a build it cannot read, fail it. */
const SUCCESS_EXIT_CODE = 0;
const FAILURE_EXIT_CODE = 1;

/**
 * @typedef {import('./first-page-scripts.mjs').ScriptMeasure} ScriptMeasure
 */

/**
 * @typedef {object} CheckScriptBudgetParams
 * @property {string} buildDirectory - Folder of the build, which holds the first page.
 * @property {number} [budgetBytes] - Most bytes, gzipped, of the scripts together; the budget of
 * the redesign by default.
 */

/**
 * @typedef {object} ScriptBudgetResult
 * @property {ScriptMeasure[]} measures - Size of each script of the first page, in page order.
 * @property {number} totalBytes - Their total, gzipped.
 * @property {number} budgetBytes - The budget they were measured against.
 * @property {boolean} isOverBudget - Whether the total is over the budget; equal to it passes.
 */

/**
 * Measures the scripts of the first page of a build against the budget.
 *
 * @param {CheckScriptBudgetParams} params - Folder of the build and budget.
 * @returns {Promise<ScriptBudgetResult>} The measures and the verdict.
 * @throws {Error} When the page is missing, names no script, or names a script the build lacks.
 */
export const checkScriptBudget = async ({
  buildDirectory,
  budgetBytes = FIRST_PAGE_SCRIPT_BUDGET_BYTES
}) => {
  const html = await readFile(path.join(buildDirectory, FIRST_PAGE_FILE_PATH), 'utf8');
  const scriptPaths = listFirstPageScripts(html);

  if (scriptPaths.length === 0) {
    throw new Error(`${FIRST_PAGE_FILE_PATH} names no script: the measure would count nothing`);
  }

  const measures = await Promise.all(
    scriptPaths.map(async scriptPath => {
      const content = await readFile(path.join(buildDirectory, scriptPath));

      return { path: scriptPath, gzipBytes: gzipSync(content, { level: GZIP_LEVEL }).length };
    })
  );
  const totalBytes = sumGzipBytes(measures);

  return { measures, totalBytes, budgetBytes, isOverBudget: totalBytes > budgetBytes };
};

const isRunDirectly = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isRunDirectly) {
  try {
    const result = await checkScriptBudget({ buildDirectory: BUILD_DIRECTORY });
    const report = formatBudgetReport(result);
    const summaryPath = process.env.GITHUB_STEP_SUMMARY;

    if (result.isOverBudget) {
      console.error(report);
    } else {
      console.log(report);
    }

    if (summaryPath) {
      await appendFile(summaryPath, formatBudgetSummary(result));
    }

    process.exitCode = result.isOverBudget ? FAILURE_EXIT_CODE : SUCCESS_EXIT_CODE;
  } catch (error) {
    console.error(
      `The script budget could not be measured: ${error.message}. Build the app first, with pnpm build.`
    );
    process.exitCode = FAILURE_EXIT_CODE;
  }
}
