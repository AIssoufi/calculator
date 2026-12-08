/**
 * Path that GitHub gives the workflow of the update jobs of Dependabot, « Dependabot Updates ».
 * It holds no file: GitHub runs it for Dependabot, with the settings of `.github/dependabot.yml`.
 */
export const DEPENDABOT_WORKFLOW_PATH = 'dynamic/dependabot/dependabot-updates';

/**
 * @typedef {object} Ecosystem
 * @property {string} id - Name that Dependabot gives the ecosystem in the titles of its runs.
 * @property {string} name - Name of the ecosystem in the issues and the output.
 * @property {RegExp} weeklyRunTitlePattern - Title of a weekly run of the ecosystem, which looks
 * for every new release, such as `npm_and_yarn in /. - Update #1749383534`. A run that refreshes
 * one pull request, after a rebase or a `@dependabot` command, names its dependencies after the
 * directory (`npm_and_yarn in / for jsdom - Update #1767956213`), so it does not match.
 */

/** @type {readonly Ecosystem[]} The ecosystems of `.github/dependabot.yml`. */
export const ECOSYSTEMS = Object.freeze([
  Object.freeze({
    id: 'npm_and_yarn',
    name: 'npm',
    weeklyRunTitlePattern: /^npm_and_yarn in \S+ - /
  }),
  Object.freeze({
    id: 'github_actions',
    name: 'GitHub Actions',
    weeklyRunTitlePattern: /^github_actions in \S+ - /
  })
]);

/**
 * Label of the issues that the check opens, which it reads back to find them, whoever opened them.
 * The check creates it when the repository lacks it.
 */
export const ALERT_LABEL = Object.freeze({
  name: 'dependabot-failure',
  color: 'B60205',
  description: 'The last weekly run of Dependabot Updates failed (Dependabot check workflow)'
});

/** Path of the workflow that runs the check, which the issues name. */
export const CHECK_WORKFLOW_PATH = '.github/workflows/dependabot-check.yml';

/**
 * Conclusions of a run that failed: an error of Dependabot, a run that ran out of time, and a run
 * that GitHub could not start.
 */
export const FAILED_CONCLUSIONS = Object.freeze(['failure', 'timed_out', 'startup_failure']);

/** Conclusion of a run that succeeded. */
export const SUCCESS_CONCLUSION = 'success';

/** What a run tells about the updates of its ecosystem. */
export const RUN_OUTCOMES = Object.freeze({
  failed: 'failed',
  succeeded: 'succeeded',
  // Cancelled, skipped or still running: it tells nothing about the updates.
  other: 'other'
});

/** What the check does with the issue of an ecosystem. */
export const ALERT_ACTIONS = Object.freeze({
  open: 'open',
  comment: 'comment',
  close: 'close',
  none: 'none'
});

/**
 * What follows the URL of a run in a text that links to it: not another digit, which would make
 * it the URL of another run.
 */
export const AFTER_RUN_URL = '(?!\\d)';

/** The day and the minute of an ISO 8601 time, such as `2026-11-25` and `16:29`. */
export const ISO_DAY_AND_MINUTE_PATTERN = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/;

/** What each action did with the issue of a failed run, in the output of the check. */
export const FAILED_RUN_ACTIONS = Object.freeze({
  [ALERT_ACTIONS.open]: 'opened',
  [ALERT_ACTIONS.comment]: 'commented on',
  [ALERT_ACTIONS.none]: 'already reported on'
});

/** State of an open issue in the API of GitHub. */
export const OPEN_STATE = 'open';

/**
 * Number of items that one request asks for, the most that the API gives: the last 100 completed
 * runs of Dependabot Updates hold several weeks of weekly runs, and the issues of the label are
 * few.
 */
export const PAGE_SIZE = 100;

/** Version of the REST API of GitHub that the requests ask for. */
export const API_VERSION = '2022-11-28';

/** API of github.com, when `GITHUB_API_URL` is unset: GitHub Actions sets it. */
export const DEFAULT_API_URL = 'https://api.github.com';

/** The slashes at the end of the URL of the API, which the routes already start with. */
export const TRAILING_SLASHES_PATTERN = /\/+$/;

/** How long a request may take before the check gives up and fails. */
export const REQUEST_TIMEOUT_MS = 20_000;

/** Status of an answer to a request for something that does not exist, such as a missing label. */
export const NOT_FOUND_STATUS = 404;

/** A repository as `owner/repo`. */
export const REPOSITORY_PATTERN = /^[^/\s]+\/[^/\s]+$/;

/** Id of a workflow run: digits without a leading zero. */
export const RUN_ID_PATTERN = /^[1-9]\d*$/;

/** How to run the check, printed after a usage error. */
export const USAGE =
  'Usage: GITHUB_TOKEN=<token> [RUN_ID=<id>] node ' +
  'scripts/dependabot-check/report-failed-runs.mjs <owner/repo>';

/** Exit codes of the check. */
export const EXIT_CODES = Object.freeze({ failed: 1, usage: 2 });
