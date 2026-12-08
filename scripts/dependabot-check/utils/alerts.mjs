import {
  AFTER_RUN_URL,
  ALERT_ACTIONS,
  CHECK_WORKFLOW_PATH,
  ISO_DAY_AND_MINUTE_PATTERN,
  OPEN_STATE,
  RUN_OUTCOMES
} from '../constants.mjs';

/**
 * @typedef {object} Issue
 * @property {number} number - Number of the issue.
 * @property {string} title - Title of the issue.
 * @property {string} state - `open` or `closed`.
 * @property {string | null} body - Text of the issue.
 * @property {object} [pull_request] - Set when the item is a pull request, which the API of the
 * issues lists too.
 */

/**
 * Gives the title of the issue of an ecosystem, which the check reads back to find it.
 *
 * @param {import('../constants.mjs').Ecosystem} ecosystem - The ecosystem.
 * @returns {string} The title, such as `Dependabot npm updates failed`.
 */
export const getAlertTitle = ecosystem => `Dependabot ${ecosystem.name} updates failed`;

/**
 * Finds the last issue opened with a title, open or closed, among the issues of the label.
 *
 * @param {{ issues: unknown, title: string }} params - The issues, as the API lists them, pull
 * requests included, and the title of the issue of an ecosystem.
 * @returns {Issue | undefined} The issue with the highest number, or `undefined` when none has
 * that title or the list is not a list.
 */
export const findLatestAlert = ({ issues, title }) => {
  if (!Array.isArray(issues)) {
    return undefined;
  }

  const isAlert = issue => Boolean(issue) && !issue.pull_request && issue.title === title;

  return issues.filter(isAlert).reduce((latest, issue) => {
    const isOpenedLater = !latest || issue.number > latest.number;

    return isOpenedLater ? issue : latest;
  }, undefined);
};

/**
 * Tells whether one of the texts already links to a run: the body of its issue, or a comment.
 *
 * @param {{ run: { html_url?: unknown }, texts: unknown[] }} params - The run, and the texts.
 * @returns {boolean} `false` for a run without a URL, and for a link to a run whose id only starts
 * with the id of this one.
 */
export const isRunMentioned = ({ run, texts }) => {
  if (typeof run?.html_url !== 'string' || run.html_url === '') {
    return false;
  }

  const runUrlPattern = new RegExp(`${RegExp.escape(run.html_url)}${AFTER_RUN_URL}`);

  return texts.some(text => typeof text === 'string' && runUrlPattern.test(text));
};

/**
 * Decides what to do with the issue of an ecosystem, from the outcome of its last weekly run:
 * - a failed run that no issue mentions yet comments on the open issue, or opens one when the last
 *   issue is closed or there is none;
 * - a failed run already mentioned, on an open issue or on one closed since, changes nothing, so a
 *   check that runs every day reports each run once;
 * - a run that succeeded closes the open issue;
 * - any other run changes nothing.
 *
 * @param {{ outcome: string, alert?: Issue, isReported: boolean }} params - One of `RUN_OUTCOMES`,
 * the last issue of the ecosystem, and whether that issue already mentions the run.
 * @returns {string} One of `ALERT_ACTIONS`.
 */
export const decideAlertAction = ({ outcome, alert, isReported }) => {
  const isAlertOpen = alert?.state === OPEN_STATE;

  if (outcome === RUN_OUTCOMES.failed) {
    if (isReported) {
      return ALERT_ACTIONS.none;
    }

    return isAlertOpen ? ALERT_ACTIONS.comment : ALERT_ACTIONS.open;
  }

  const isFixed = outcome === RUN_OUTCOMES.succeeded && isAlertOpen;

  return isFixed ? ALERT_ACTIONS.close : ALERT_ACTIONS.none;
};

/**
 * Writes when a run was created, in UTC.
 *
 * @param {{ created_at?: unknown }} run - The run.
 * @returns {string} Such as `2026-11-25 at 16:29 UTC`, or `an unknown time`.
 */
export const formatRunTime = run => {
  const createdAt = new Date(typeof run?.created_at === 'string' ? run.created_at : Number.NaN);

  if (Number.isNaN(createdAt.getTime())) {
    return 'an unknown time';
  }

  const [, day, minute] = createdAt.toISOString().match(ISO_DAY_AND_MINUTE_PATTERN);

  return `${day} at ${minute} UTC`;
};

/**
 * Writes a Markdown link to a run, named after its title.
 *
 * @param {{ display_title?: unknown, html_url: string }} run - The run.
 * @returns {string} Such as `[npm_and_yarn in /. - Update #1](https://github.com/…/runs/1)`.
 */
export const formatRunLink = run => {
  const title = typeof run.display_title === 'string' ? run.display_title : 'Dependabot Updates';

  return `[${title}](${run.html_url})`;
};

/**
 * Writes the body of a new issue about a failed run.
 *
 * @param {{ ecosystem: import('../constants.mjs').Ecosystem, run: { display_title?: unknown,
 * html_url: string, created_at?: unknown } }} params - The ecosystem, and its failed run.
 * @returns {string} Markdown.
 */
export const formatAlertBody = ({ ecosystem, run }) =>
  [
    `The last weekly run of Dependabot Updates for ${ecosystem.name} failed, on ` +
      `${formatRunTime(run)}: ${formatRunLink(run)}.`,
    'A failed run opens no pull request and shows only in the Actions tab, so the ' +
      `${ecosystem.name} updates stop until a run succeeds. ` +
      'The log of the run tells why it failed.',
    `The Dependabot check workflow (\`${CHECK_WORKFLOW_PATH}\`) comments here on each new failed ` +
      'run, and closes this issue once a weekly run succeeds.'
  ].join('\n\n');

/**
 * Writes the comment about another failed run, on the open issue.
 *
 * @param {{ display_title?: unknown, html_url: string, created_at?: unknown }} run - The run.
 * @returns {string} Markdown.
 */
export const formatFailureComment = run =>
  `Another weekly run failed, on ${formatRunTime(run)}: ${formatRunLink(run)}.`;

/**
 * Writes the comment about a run that succeeded, before the issue closes.
 *
 * @param {{ display_title?: unknown, html_url: string, created_at?: unknown }} run - The run.
 * @returns {string} Markdown.
 */
export const formatSuccessComment = run =>
  `The weekly run of ${formatRunTime(run)} succeeded: ${formatRunLink(run)}. Closing this issue.`;
