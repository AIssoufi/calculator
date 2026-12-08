import { ALERT_ACTIONS, FAILED_RUN_ACTIONS, RUN_OUTCOMES } from '../constants.mjs';

/**
 * Writes the line of the output about an ecosystem.
 *
 * @param {{ ecosystem: import('../constants.mjs').Ecosystem, run?: { html_url?: unknown,
 * conclusion?: unknown, status?: unknown }, outcome?: string, action?: string, issueNumber?: number
 * }} params - The ecosystem, its last weekly run, if any, the outcome of that run (one of
 * `RUN_OUTCOMES`), what the check did with the issue (one of `ALERT_ACTIONS`), and the number of
 * that issue.
 * @returns {string} Such as `npm: the last weekly run failed, opened #201: <URL of the run>`.
 */
export const formatReportLine = ({ ecosystem, run, outcome, action, issueNumber }) => {
  const prefix = `${ecosystem.name}: `;

  if (!run) {
    return `${prefix}no weekly run of Dependabot Updates yet`;
  }

  const runUrl = run.html_url;
  const hasIssue = Number.isInteger(issueNumber);

  if (outcome === RUN_OUTCOMES.failed) {
    const done = hasIssue ? `, ${FAILED_RUN_ACTIONS[action]} #${issueNumber}` : '';

    return `${prefix}the last weekly run failed${done}: ${runUrl}`;
  }

  if (outcome === RUN_OUTCOMES.succeeded) {
    const isClosed = hasIssue && action === ALERT_ACTIONS.close;
    const done = isClosed ? `, closed #${issueNumber}` : '';

    return `${prefix}the last weekly run succeeded${done}: ${runUrl}`;
  }

  const state = run.conclusion ?? run.status ?? 'unknown';

  return `${prefix}the last weekly run tells nothing about the updates (${state}): ${runUrl}`;
};
