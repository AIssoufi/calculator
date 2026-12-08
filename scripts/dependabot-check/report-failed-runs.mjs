// Reads the last weekly run of « Dependabot Updates » for each ecosystem of
// `.github/dependabot.yml` (npm, GitHub Actions), and keeps one issue per ecosystem in step with
// it: a failed run opens an issue with its link, or comments on the open one, never a second one;
// a run that succeeded closes it. Each run is reported once, so the check may run every day. The
// runs that refresh one pull request are left out. The script exits 0 once every ecosystem is
// reported, 1 when GitHub refuses a request or gives no readable answer, and 2 on a usage error.
// Usage: GITHUB_TOKEN=<token> [RUN_ID=<id>] \
//   node scripts/dependabot-check/report-failed-runs.mjs <owner/repo>
// RUN_ID reads that run of Dependabot Updates as the last weekly run of its ecosystem, to try the
// check on an older failed run. GitHub Actions sets GITHUB_API_URL, which defaults to the API of
// github.com.
import {
  ALERT_ACTIONS,
  ALERT_LABEL,
  DEFAULT_API_URL,
  DEPENDABOT_WORKFLOW_PATH,
  ECOSYSTEMS,
  EXIT_CODES,
  NOT_FOUND_STATUS,
  PAGE_SIZE,
  RUN_OUTCOMES,
  USAGE
} from './constants.mjs';
import { createGitHubClient, expectList, GitHubApiError } from './github-api.mjs';
import {
  decideAlertAction,
  findLatestAlert,
  formatAlertBody,
  formatFailureComment,
  formatSuccessComment,
  getAlertTitle,
  isRunMentioned
} from './utils/alerts.mjs';
import { formatReportLine } from './utils/report-lines.mjs';
import { findLastWeeklyRun, getRunOutcome, isReadableRun, isWeeklyRunOf } from './utils/runs.mjs';
import { parseUsage } from './utils/usage.mjs';

/**
 * Prints a line of the output. In GitHub Actions, a line with an annotation also shows on the
 * summary of the run.
 *
 * @param {{ line: string, annotation?: 'warning' | 'error' }} params - The line, and the kind of
 * annotation it becomes.
 */
const print = ({ line, annotation }) => {
  const isAnnotated = Boolean(annotation) && Boolean(process.env.GITHUB_ACTIONS);

  console.log(`${isAnnotated ? `::${annotation}::` : ''}${line}`);
};

/**
 * Finds the workflow of Dependabot Updates among the workflows of the repository.
 *
 * @param {{ client: ReturnType<typeof createGitHubClient>, repository: string }} params - The
 * client, and the repository.
 * @returns {Promise<{ id: number } | undefined>} `undefined` when Dependabot never ran there.
 */
const findDependabotWorkflow = async ({ client, repository }) => {
  const route = `/repos/${repository}/actions/workflows`;
  const { data } = await client.request({ route, query: { per_page: PAGE_SIZE } });
  const workflows = expectList({ value: data?.workflows, description: `GET ${route}` });

  return workflows.find(workflow => workflow?.path === DEPENDABOT_WORKFLOW_PATH);
};

/**
 * Lists the last completed runs of Dependabot Updates, the newest first.
 *
 * @param {{ client: ReturnType<typeof createGitHubClient>, repository: string, workflowId: number
 * }} params - The client, the repository, and the id of the workflow.
 * @returns {Promise<unknown[]>} The runs, as the API gives them.
 */
const listCompletedRuns = async ({ client, repository, workflowId }) => {
  const route = `/repos/${repository}/actions/workflows/${workflowId}/runs`;
  const query = { status: 'completed', exclude_pull_requests: true, per_page: PAGE_SIZE };
  const { data } = await client.request({ route, query });

  return expectList({ value: data?.workflow_runs, description: `GET ${route}` });
};

/**
 * Reads the run that `RUN_ID` names, which must be a weekly run of Dependabot Updates.
 *
 * @param {{ client: ReturnType<typeof createGitHubClient>, repository: string, runId: string }}
 * params - The client, the repository, and the id of the run.
 * @returns {Promise<object>} The run.
 * @throws {Error} When the run belongs to another workflow or refreshes one pull request.
 */
const getChosenRun = async ({ client, repository, runId }) => {
  const { data: run } = await client.request({
    route: `/repos/${repository}/actions/runs/${runId}`
  });
  const isDependabotRun = run?.path === DEPENDABOT_WORKFLOW_PATH;
  const isWeeklyRun = ECOSYSTEMS.some(ecosystem => isWeeklyRunOf({ run, ecosystem }));

  if (!isDependabotRun || !isWeeklyRun) {
    throw new Error(`run ${runId} is not a weekly run of Dependabot Updates`);
  }

  return run;
};

/**
 * Lists the issues of the alert label, open and closed, the newest first.
 *
 * @param {{ client: ReturnType<typeof createGitHubClient>, repository: string }} params - The
 * client, and the repository.
 * @returns {Promise<unknown[]>} The issues, as the API gives them.
 */
const listAlerts = async ({ client, repository }) => {
  const route = `/repos/${repository}/issues`;
  const query = {
    labels: ALERT_LABEL.name,
    state: 'all',
    sort: 'created',
    direction: 'desc',
    per_page: PAGE_SIZE
  };
  const { data } = await client.request({ route, query });

  return expectList({ value: data, description: `GET ${route}` });
};

/**
 * Tells whether an issue already links to a run, in its body or in a comment written since the run
 * was created.
 *
 * @param {{ client: ReturnType<typeof createGitHubClient>, repository: string, alert: { number:
 * number, body?: unknown }, run: { html_url: string, created_at: string } }} params - The client,
 * the repository, the issue, and the run.
 */
const isRunReportedOn = async ({ client, repository, alert, run }) => {
  if (isRunMentioned({ run, texts: [alert.body] })) {
    return true;
  }

  const route = `/repos/${repository}/issues/${alert.number}/comments`;
  const query = { since: run.created_at, per_page: PAGE_SIZE };
  const { data } = await client.request({ route, query });
  const comments = expectList({ value: data, description: `GET ${route}` });

  return isRunMentioned({ run, texts: comments.map(comment => comment?.body) });
};

/**
 * Creates the alert label when the repository lacks it.
 *
 * @param {{ client: ReturnType<typeof createGitHubClient>, repository: string }} params - The
 * client, and the repository.
 */
const ensureAlertLabel = async ({ client, repository }) => {
  const route = `/repos/${repository}/labels/${encodeURIComponent(ALERT_LABEL.name)}`;
  const { status } = await client.request({ route, acceptedStatuses: [NOT_FOUND_STATUS] });

  if (status === NOT_FOUND_STATUS) {
    await client.request({
      method: 'POST',
      route: `/repos/${repository}/labels`,
      body: ALERT_LABEL
    });
  }
};

/**
 * Opens the issue of an ecosystem about a failed run, with the alert label. GitHub drops the
 * labels of a new issue that its author may not set, so a label missing from the answer is added
 * apart: without it, the next check would not find the issue and would open another one.
 *
 * @param {{ client: ReturnType<typeof createGitHubClient>, repository: string, ecosystem:
 * import('./constants.mjs').Ecosystem, run: object }} params - The client, the repository, the
 * ecosystem, and its failed run.
 * @returns {Promise<number>} The number of the new issue.
 */
const openAlert = async ({ client, repository, ecosystem, run }) => {
  const route = `/repos/${repository}/issues`;

  await ensureAlertLabel({ client, repository });

  const { data: issue } = await client.request({
    method: 'POST',
    route,
    body: {
      title: getAlertTitle(ecosystem),
      body: formatAlertBody({ ecosystem, run }),
      labels: [ALERT_LABEL.name]
    }
  });

  if (!Number.isInteger(issue?.number)) {
    throw new GitHubApiError({ message: `GitHub gave an unreadable answer to POST ${route}` });
  }

  const labels = Array.isArray(issue.labels) ? issue.labels : [];
  const hasAlertLabel = labels.some(label => label?.name === ALERT_LABEL.name);

  if (!hasAlertLabel) {
    await client.request({
      method: 'POST',
      route: `${route}/${issue.number}/labels`,
      body: { labels: [ALERT_LABEL.name] }
    });
  }

  return issue.number;
};

/**
 * Comments on an issue.
 *
 * @param {{ client: ReturnType<typeof createGitHubClient>, repository: string, issueNumber:
 * number, body: string }} params - The client, the repository, the issue, and the comment.
 */
const comment = ({ client, repository, issueNumber, body }) =>
  client.request({
    method: 'POST',
    route: `/repos/${repository}/issues/${issueNumber}/comments`,
    body: { body }
  });

/**
 * Says on the open issue of an ecosystem that a run succeeded, then closes it as completed.
 *
 * @param {{ client: ReturnType<typeof createGitHubClient>, repository: string, issueNumber:
 * number, run: object }} params - The client, the repository, the issue, and the run.
 */
const closeAlert = async ({ client, repository, issueNumber, run }) => {
  await comment({ client, repository, issueNumber, body: formatSuccessComment(run) });
  await client.request({
    method: 'PATCH',
    route: `/repos/${repository}/issues/${issueNumber}`,
    body: { state: 'closed', state_reason: 'completed' }
  });
};

/**
 * Reports the last weekly run of an ecosystem on its issue, and prints what it did.
 *
 * @param {{ client: ReturnType<typeof createGitHubClient>, repository: string, ecosystem:
 * import('./constants.mjs').Ecosystem, run?: object, alerts: unknown[] }} params - The client, the
 * repository, the ecosystem, its last weekly run, if any, and the issues of the alert label.
 */
const reportEcosystem = async ({ client, repository, ecosystem, run, alerts }) => {
  if (!run) {
    print({ line: formatReportLine({ ecosystem }) });

    return;
  }

  if (!isReadableRun(run)) {
    throw new GitHubApiError({ message: `GitHub gave an unreadable run of ${ecosystem.name}` });
  }

  const outcome = getRunOutcome(run);
  const alert = findLatestAlert({ issues: alerts, title: getAlertTitle(ecosystem) });
  const mayBeReported = outcome === RUN_OUTCOMES.failed && Boolean(alert);
  const isReported = mayBeReported && (await isRunReportedOn({ client, repository, alert, run }));
  const action = decideAlertAction({ outcome, alert, isReported });
  let issueNumber = alert?.number;

  if (action === ALERT_ACTIONS.open) {
    issueNumber = await openAlert({ client, repository, ecosystem, run });
  } else if (action === ALERT_ACTIONS.comment) {
    await comment({ client, repository, issueNumber, body: formatFailureComment(run) });
  } else if (action === ALERT_ACTIONS.close) {
    await closeAlert({ client, repository, issueNumber, run });
  }

  print({
    line: formatReportLine({ ecosystem, run, outcome, action, issueNumber }),
    annotation: outcome === RUN_OUTCOMES.failed ? 'warning' : undefined
  });
};

/**
 * Reports the last weekly run of each ecosystem.
 *
 * @param {{ client: ReturnType<typeof createGitHubClient>, repository: string, runId?: string }}
 * params - The client, the repository, and the id of a run to read as the last weekly run of its
 * ecosystem.
 */
const reportDependabotRuns = async ({ client, repository, runId }) => {
  const workflow = await findDependabotWorkflow({ client, repository });

  if (!workflow) {
    print({ line: `Dependabot Updates: no such workflow in ${repository}, nothing to check` });

    return;
  }

  const runs = await listCompletedRuns({ client, repository, workflowId: workflow.id });
  const chosenRun = runId ? await getChosenRun({ client, repository, runId }) : undefined;
  const alerts = await listAlerts({ client, repository });

  for (const ecosystem of ECOSYSTEMS) {
    const isChosenRunOfEcosystem = isWeeklyRunOf({ run: chosenRun, ecosystem });
    const run = isChosenRunOfEcosystem ? chosenRun : findLastWeeklyRun({ runs, ecosystem });

    await reportEcosystem({ client, repository, ecosystem, run, alerts });
  }
};

const main = async () => {
  const usage = parseUsage({ args: process.argv.slice(2), env: process.env });

  if ('error' in usage) {
    console.error(`${usage.error}\n${USAGE}`);
    process.exitCode = EXIT_CODES.usage;

    return;
  }

  const { repository, token, runId } = usage;
  const client = createGitHubClient({
    apiUrl: process.env.GITHUB_API_URL || DEFAULT_API_URL,
    token
  });

  try {
    await reportDependabotRuns({ client, repository, runId });
  } catch (error) {
    print({ line: `FAIL ${error.message}`, annotation: 'error' });
    process.exitCode = EXIT_CODES.failed;
  }
};

await main();
