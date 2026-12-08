import { FAILED_CONCLUSIONS, RUN_OUTCOMES, SUCCESS_CONCLUSION } from '../constants.mjs';

/**
 * @typedef {object} WorkflowRun
 * @property {number} id - Id of the run.
 * @property {string} path - Path of its workflow, such as `DEPENDABOT_WORKFLOW_PATH`.
 * @property {string} display_title - Title of the run, which names its ecosystem.
 * @property {string} html_url - Page of the run on GitHub.
 * @property {string} created_at - When the run was created, as an ISO 8601 time in UTC.
 * @property {string | null} conclusion - How a completed run ended, `null` while it runs.
 */

/**
 * Tells whether a run of Dependabot Updates is the weekly run of an ecosystem, the one that looks
 * for every new release, rather than the refresh of one pull request.
 *
 * @param {{ run: unknown, ecosystem: import('../constants.mjs').Ecosystem }} params - The run, as
 * the API gives it, and the ecosystem.
 * @returns {boolean} `false` for a run without a title, or anything that is not a run.
 * @example
 * isWeeklyRunOf({ run: { display_title: 'npm_and_yarn in /. - Update #1' }, ecosystem }); // true
 */
export const isWeeklyRunOf = ({ run, ecosystem }) => {
  const title = run?.display_title;

  return typeof title === 'string' && ecosystem.weeklyRunTitlePattern.test(title);
};

/**
 * Finds the last weekly run of an ecosystem: the one created last, whatever the order of the list.
 *
 * @param {{ runs: unknown, ecosystem: import('../constants.mjs').Ecosystem }} params - The runs of
 * Dependabot Updates, and the ecosystem.
 * @returns {WorkflowRun | undefined} `undefined` when no run of the list is a weekly run of the
 * ecosystem, or the list is not a list.
 */
export const findLastWeeklyRun = ({ runs, ecosystem }) => {
  if (!Array.isArray(runs)) {
    return undefined;
  }

  return runs
    .filter(run => isWeeklyRunOf({ run, ecosystem }))
    .reduce((lastRun, run) => {
      // ISO 8601 times in UTC sort as text.
      const isCreatedLater = !lastRun || String(run.created_at) > String(lastRun.created_at);

      return isCreatedLater ? run : lastRun;
    }, undefined);
};

/**
 * Tells whether a run holds what the check writes and searches in the issues: the URL of its page
 * and when it was created.
 *
 * @param {unknown} run - The run, as the API gives it.
 * @returns {boolean} `false` when either is missing or not a text, or for anything that is not a
 * run.
 */
export const isReadableRun = run => {
  const hasUrl = typeof run?.html_url === 'string' && run.html_url !== '';
  const hasCreationTime = typeof run?.created_at === 'string' && run.created_at !== '';

  return hasUrl && hasCreationTime;
};

/**
 * Tells what a run says about the updates of its ecosystem.
 *
 * @param {unknown} run - The run, as the API gives it.
 * @returns {string} One of `RUN_OUTCOMES`: `failed` for a failure, a timeout or a run that could
 * not start, `succeeded` for a success, and `other` for a cancelled, skipped or running run, or
 * anything that is not a run.
 */
export const getRunOutcome = run => {
  const conclusion = run?.conclusion;

  if (FAILED_CONCLUSIONS.includes(conclusion)) {
    return RUN_OUTCOMES.failed;
  }

  return conclusion === SUCCESS_CONCLUSION ? RUN_OUTCOMES.succeeded : RUN_OUTCOMES.other;
};
