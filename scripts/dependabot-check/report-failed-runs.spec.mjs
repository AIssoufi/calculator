import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { after, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { ALERT_LABEL } from './constants.mjs';
import {
  DEPENDABOT_WORKFLOW,
  REPOSITORY,
  findClosedUrl,
  startFakeGitHub
} from './fixtures/fake-github.mjs';

const CHECK_SCRIPT = fileURLToPath(new URL('./report-failed-runs.mjs', import.meta.url));

const TOKEN = 'a-token';
const NPM_TITLE = 'Dependabot npm updates failed';
const ACTIONS_TITLE = 'Dependabot GitHub Actions updates failed';
const RUNS_ROUTE = `/actions/workflows/${DEPENDABOT_WORKFLOW.id}/runs`;

/**
 * Environment of this process without FORCE_COLOR, and with NO_COLOR, so that no tool colors the
 * text that the tests read.
 */
const PLAIN_ENV = {
  ...Object.fromEntries(Object.entries(process.env).filter(([name]) => name !== 'FORCE_COLOR')),
  NO_COLOR: '1'
};

const execFileAsync = promisify(execFile);
const fakes = [];

after(() => fakes.forEach(fake => fake.close()));

/** URL of the page of a run. */
const runUrl = id => `https://github.com/${REPOSITORY}/actions/runs/${id}`;

/**
 * A completed run of Dependabot Updates, as the API gives it.
 *
 * @param {{ id: number, ecosystem?: string, conclusion?: string, createdAt?: string, title?: string
 * }} params - Id of the run, the name of its ecosystem in Dependabot, how it ended, when it was
 * created, and its title, the title of a weekly run by default.
 */
const createRun = ({
  id,
  ecosystem = 'npm_and_yarn',
  conclusion = 'success',
  createdAt = '2026-12-02T16:04:39Z',
  title = `${ecosystem} in /. - Update #${id}`
}) => ({
  id,
  path: DEPENDABOT_WORKFLOW.path,
  display_title: title,
  html_url: runUrl(id),
  status: 'completed',
  conclusion,
  created_at: createdAt
});

const FAILED_NPM_RUN = createRun({
  id: 101,
  conclusion: 'failure',
  createdAt: '2026-11-25T16:29:02Z'
});
const NEXT_FAILED_NPM_RUN = createRun({
  id: 102,
  conclusion: 'failure',
  createdAt: '2026-12-02T16:04:39Z'
});
const SUCCESSFUL_NPM_RUN = createRun({ id: 103, createdAt: '2026-12-09T16:04:39Z' });
const SUCCESSFUL_ACTIONS_RUN = createRun({ id: 201, ecosystem: 'github_actions' });
const FAILED_ACTIONS_RUN = createRun({
  id: 202,
  ecosystem: 'github_actions',
  conclusion: 'failure'
});

/** Starts a fake API, closed after the tests. */
const startFake = async params => {
  const fake = await startFakeGitHub(params);

  fakes.push(fake);

  return fake;
};

/**
 * Runs the check asynchronously, so that the fake API of this process can answer it.
 *
 * @param {{ apiUrl?: string, args?: string[], env?: Record<string, string> }} params - Base URL of
 * the API, the arguments of the script, and environment variables added to a run outside GitHub
 * Actions, with a token and without RUN_ID.
 */
const runCheck = async ({ apiUrl = '', args = [REPOSITORY], env = {} }) => {
  const options = {
    env: {
      ...PLAIN_ENV,
      GITHUB_API_URL: apiUrl,
      GITHUB_ACTIONS: '',
      GITHUB_TOKEN: TOKEN,
      RUN_ID: '',
      ...env
    }
  };

  try {
    const { stdout, stderr } = await execFileAsync('node', [CHECK_SCRIPT, ...args], options);

    return { exitCode: 0, stdout, stderr };
  } catch (error) {
    return { exitCode: error.code, stdout: error.stdout, stderr: error.stderr };
  }
};

/** The requests that changed something. */
const writesOf = requests => requests.filter(({ method }) => method !== 'GET');

/** The issues of the fake API with a title. */
const issuesTitled = ({ state, title }) => state.issues.filter(issue => issue.title === title);

describe('report-failed-runs.mjs', () => {
  describe('on a failed run', () => {
    it('opens one issue with the link of the run and the alert label', async () => {
      const fake = await startFake({ runs: [FAILED_NPM_RUN, SUCCESSFUL_ACTIONS_RUN] });
      const { exitCode, stdout } = await runCheck({ apiUrl: fake.apiUrl });
      const [issue] = issuesTitled({ state: fake.state, title: NPM_TITLE });

      assert.equal(exitCode, 0);
      assert.equal(fake.state.issues.length, 1);
      assert.equal(issue.state, 'open');
      assert.deepEqual(issue.labels, [ALERT_LABEL.name]);
      assert.match(issue.body, new RegExp(`\\(${runUrl(101)}\\)`));
      assert.equal(
        stdout,
        `npm: the last weekly run failed, opened #1: ${runUrl(101)}\n` +
          `GitHub Actions: the last weekly run succeeded: ${runUrl(201)}\n`
      );
    });

    it('creates the alert label when the repository lacks it', async () => {
      const fake = await startFake({ runs: [FAILED_NPM_RUN] });

      await runCheck({ apiUrl: fake.apiUrl });

      const labelWrites = writesOf(fake.requests).filter(({ path }) => path === '/labels');

      assert.equal(labelWrites.length, 1);
      assert.deepEqual(labelWrites[0].body, { ...ALERT_LABEL });
    });

    it('keeps the label of the repository', async () => {
      const fake = await startFake({ runs: [FAILED_NPM_RUN], labels: [ALERT_LABEL.name] });

      await runCheck({ apiUrl: fake.apiUrl });

      assert.equal(writesOf(fake.requests).filter(({ path }) => path === '/labels').length, 0);
    });

    it('adds the label apart when GitHub drops the labels of the new issue', async () => {
      const fake = await startFake({ runs: [FAILED_NPM_RUN], dropsLabelsOfNewIssues: true });

      await runCheck({ apiUrl: fake.apiUrl });

      assert.deepEqual(fake.state.issues[0].labels, [ALERT_LABEL.name]);

      // The next check finds the issue instead of opening another one.
      await runCheck({ apiUrl: fake.apiUrl });

      assert.equal(fake.state.issues.length, 1);
    });

    it('comments on the open issue for a second failed run, opening no other', async () => {
      const fake = await startFake({ runs: [FAILED_NPM_RUN] });

      await runCheck({ apiUrl: fake.apiUrl });
      fake.state.runs.unshift(NEXT_FAILED_NPM_RUN);

      const { exitCode, stdout } = await runCheck({ apiUrl: fake.apiUrl });
      const issues = issuesTitled({ state: fake.state, title: NPM_TITLE });

      assert.equal(exitCode, 0);
      assert.equal(issues.length, 1);
      assert.equal(issues[0].comments.length, 1);
      assert.match(
        issues[0].comments[0],
        /^Another weekly run failed, on 2026-12-02 at 16:04 UTC: /
      );
      assert.match(issues[0].comments[0], new RegExp(`\\(${runUrl(102)}\\)`));
      assert.match(
        stdout,
        new RegExp(`^npm: the last weekly run failed, commented on #1: ${runUrl(102)}$`, 'm')
      );
    });

    it('reports each failed run once, however often the check runs', async () => {
      const fake = await startFake({ runs: [FAILED_NPM_RUN] });

      await runCheck({ apiUrl: fake.apiUrl });
      fake.state.runs.unshift(NEXT_FAILED_NPM_RUN);
      await runCheck({ apiUrl: fake.apiUrl });

      const writeCount = writesOf(fake.requests).length;
      const { stdout } = await runCheck({ apiUrl: fake.apiUrl });

      assert.equal(writesOf(fake.requests).length, writeCount);
      assert.match(
        stdout,
        new RegExp(`^npm: the last weekly run failed, already reported on #1: ${runUrl(102)}$`, 'm')
      );
    });

    it('reads the comments written since the run was created', async () => {
      const fake = await startFake({
        runs: [NEXT_FAILED_NPM_RUN],
        issues: [{ number: 1, title: NPM_TITLE, labels: [ALERT_LABEL.name], body: 'Older run.' }]
      });

      await runCheck({ apiUrl: fake.apiUrl });

      const commentReads = fake.requests.filter(
        ({ method, path }) => method === 'GET' && path === '/issues/1/comments'
      );

      assert.equal(commentReads.length, 1);
      assert.equal(commentReads[0].query.get('since'), NEXT_FAILED_NPM_RUN.created_at);
    });

    it('opens a new issue for a new failed run once the last issue is closed', async () => {
      const fake = await startFake({
        runs: [NEXT_FAILED_NPM_RUN],
        issues: [
          {
            number: 7,
            title: NPM_TITLE,
            state: 'closed',
            labels: [ALERT_LABEL.name],
            body: `Failed: ${runUrl(101)}`
          }
        ]
      });
      const { stdout } = await runCheck({ apiUrl: fake.apiUrl });

      assert.equal(fake.state.issues.length, 2);
      assert.equal(fake.state.issues[1].number, 8);
      assert.equal(fake.state.issues[1].state, 'open');
      assert.match(stdout, /^npm: the last weekly run failed, opened #8: /m);
    });

    it('leaves closed an issue closed by hand while its run still is the last', async () => {
      const fake = await startFake({
        runs: [FAILED_NPM_RUN],
        issues: [
          {
            number: 7,
            title: NPM_TITLE,
            state: 'closed',
            labels: [ALERT_LABEL.name],
            body: `Failed: ${runUrl(101)}.`
          }
        ]
      });
      const { stdout } = await runCheck({ apiUrl: fake.apiUrl });

      assert.deepEqual(writesOf(fake.requests), []);
      assert.match(stdout, /^npm: the last weekly run failed, already reported on #7: /m);
    });

    it('opens one issue for each ecosystem whose last run failed', async () => {
      const fake = await startFake({ runs: [FAILED_NPM_RUN, FAILED_ACTIONS_RUN] });

      await runCheck({ apiUrl: fake.apiUrl });

      assert.deepEqual(
        fake.state.issues.map(({ number, title }) => [number, title]),
        [
          [1, NPM_TITLE],
          [2, ACTIONS_TITLE]
        ]
      );
      assert.match(
        fake.state.issues[1].body,
        /^The last weekly run of Dependabot Updates for GitHub Actions failed/
      );
    });

    for (const conclusion of ['timed_out', 'startup_failure']) {
      it(`reads a run that ended with ${conclusion} as failed`, async () => {
        const fake = await startFake({ runs: [createRun({ id: 104, conclusion })] });

        await runCheck({ apiUrl: fake.apiUrl });

        assert.equal(fake.state.issues.length, 1);
      });
    }

    it('turns the line of a failed run into a warning in GitHub Actions', async () => {
      const fake = await startFake({ runs: [FAILED_NPM_RUN, SUCCESSFUL_ACTIONS_RUN] });
      const { stdout } = await runCheck({ apiUrl: fake.apiUrl, env: { GITHUB_ACTIONS: 'true' } });

      assert.equal(
        stdout,
        `::warning::npm: the last weekly run failed, opened #1: ${runUrl(101)}\n` +
          `GitHub Actions: the last weekly run succeeded: ${runUrl(201)}\n`
      );
    });
  });

  describe('on a run that succeeded', () => {
    it('says so on the open issue and closes it', async () => {
      const fake = await startFake({ runs: [FAILED_NPM_RUN] });

      await runCheck({ apiUrl: fake.apiUrl });
      fake.state.runs.unshift(SUCCESSFUL_NPM_RUN);

      const { exitCode, stdout } = await runCheck({ apiUrl: fake.apiUrl });
      const [issue] = fake.state.issues;

      assert.equal(exitCode, 0);
      assert.equal(issue.state, 'closed');
      assert.equal(issue.state_reason, 'completed');
      assert.equal(
        issue.comments.at(-1),
        'The weekly run of 2026-12-09 at 16:04 UTC succeeded: ' +
          `[npm_and_yarn in /. - Update #103](${runUrl(103)}). Closing this issue.`
      );
      assert.match(
        stdout,
        new RegExp(`^npm: the last weekly run succeeded, closed #1: ${runUrl(103)}$`, 'm')
      );
    });

    it('changes nothing without an open issue', async () => {
      const fake = await startFake({
        runs: [SUCCESSFUL_NPM_RUN, SUCCESSFUL_ACTIONS_RUN],
        issues: [{ number: 7, title: NPM_TITLE, state: 'closed', labels: [ALERT_LABEL.name] }]
      });
      const { exitCode } = await runCheck({ apiUrl: fake.apiUrl });

      assert.equal(exitCode, 0);
      assert.deepEqual(writesOf(fake.requests), []);
    });
  });

  describe('on the runs it reads', () => {
    it('leaves out the newer refreshes of pull requests', async () => {
      const refresh = createRun({
        id: 105,
        title: 'npm_and_yarn in / for jsdom - Update #105',
        createdAt: '2026-12-08T00:30:23Z'
      });
      const fake = await startFake({ runs: [refresh, FAILED_NPM_RUN] });
      const { stdout } = await runCheck({ apiUrl: fake.apiUrl });

      assert.equal(fake.state.issues.length, 1);
      assert.match(
        stdout,
        new RegExp(`^npm: the last weekly run failed, opened #1: ${runUrl(101)}$`, 'm')
      );
    });

    it('reads the last weekly run, whatever the order of the list', async () => {
      const fake = await startFake({ runs: [FAILED_NPM_RUN, SUCCESSFUL_NPM_RUN] });
      const { stdout } = await runCheck({ apiUrl: fake.apiUrl });

      assert.equal(fake.state.issues.length, 0);
      assert.match(stdout, new RegExp(`^npm: the last weekly run succeeded: ${runUrl(103)}$`, 'm'));
    });

    it('changes nothing on a cancelled run, even with an open issue', async () => {
      const fake = await startFake({
        runs: [createRun({ id: 106, conclusion: 'cancelled' })],
        issues: [{ number: 7, title: NPM_TITLE, labels: [ALERT_LABEL.name] }]
      });
      const { stdout } = await runCheck({ apiUrl: fake.apiUrl });

      assert.deepEqual(writesOf(fake.requests), []);
      assert.match(
        stdout,
        /^npm: the last weekly run tells nothing about the updates \(cancelled\): /m
      );
    });

    it('says when an ecosystem has no weekly run yet', async () => {
      const fake = await startFake({ runs: [SUCCESSFUL_ACTIONS_RUN] });
      const { exitCode, stdout } = await runCheck({ apiUrl: fake.apiUrl });

      assert.equal(exitCode, 0);
      assert.match(stdout, /^npm: no weekly run of Dependabot Updates yet$/m);
    });

    it('checks nothing in a repository where Dependabot never ran', async () => {
      const fake = await startFake({ workflows: [{ id: 1, path: '.github/workflows/ci.yml' }] });
      const { exitCode, stdout } = await runCheck({ apiUrl: fake.apiUrl });

      assert.equal(exitCode, 0);
      assert.equal(
        stdout,
        `Dependabot Updates: no such workflow in ${REPOSITORY}, nothing to check\n`
      );
      assert.equal(fake.requests.length, 1);
    });

    it('asks for the last completed runs and every issue of the label', async () => {
      const fake = await startFake({ runs: [SUCCESSFUL_NPM_RUN] });

      await runCheck({ apiUrl: fake.apiUrl });

      const runsRequest = fake.requests.find(({ path }) => path === RUNS_ROUTE);
      const issuesRequest = fake.requests.find(({ path }) => path === '/issues');

      assert.equal(runsRequest.query.get('status'), 'completed');
      assert.equal(runsRequest.query.get('per_page'), '100');
      assert.equal(issuesRequest.query.get('labels'), ALERT_LABEL.name);
      assert.equal(issuesRequest.query.get('state'), 'all');
    });
  });

  describe('with RUN_ID', () => {
    it('reads that run as the last weekly run of its ecosystem', async () => {
      const fake = await startFake({
        runs: [SUCCESSFUL_NPM_RUN, FAILED_NPM_RUN, SUCCESSFUL_ACTIONS_RUN]
      });
      const { stdout } = await runCheck({ apiUrl: fake.apiUrl, env: { RUN_ID: '101' } });

      assert.equal(fake.state.issues.length, 1);
      assert.equal(
        stdout,
        `npm: the last weekly run failed, opened #1: ${runUrl(101)}\n` +
          `GitHub Actions: the last weekly run succeeded: ${runUrl(201)}\n`
      );
    });

    it('fails on a run that refreshes one pull request', async () => {
      const refresh = createRun({ id: 105, title: 'npm_and_yarn in / for jsdom - Update #105' });
      const fake = await startFake({ runs: [refresh] });
      const { exitCode, stdout } = await runCheck({ apiUrl: fake.apiUrl, env: { RUN_ID: '105' } });

      assert.equal(exitCode, 1);
      assert.equal(stdout, 'FAIL run 105 is not a weekly run of Dependabot Updates\n');
      assert.deepEqual(writesOf(fake.requests), []);
    });

    it('fails on a run of another workflow', async () => {
      const fake = await startFake({
        runs: [{ ...FAILED_NPM_RUN, path: '.github/workflows/ci.yml' }]
      });
      const { exitCode, stdout } = await runCheck({ apiUrl: fake.apiUrl, env: { RUN_ID: '101' } });

      assert.equal(exitCode, 1);
      assert.equal(stdout, 'FAIL run 101 is not a weekly run of Dependabot Updates\n');
    });

    it('fails on an unknown run', async () => {
      const fake = await startFake({ runs: [FAILED_NPM_RUN] });
      const { exitCode, stdout } = await runCheck({ apiUrl: fake.apiUrl, env: { RUN_ID: '999' } });

      assert.equal(exitCode, 1);
      assert.equal(
        stdout,
        `FAIL GitHub answered 404 to GET /repos/${REPOSITORY}/actions/runs/999\n`
      );
    });
  });

  describe('on the requests', () => {
    it('sends the token and the version of the API, and prints the token nowhere', async () => {
      const fake = await startFake({ runs: [FAILED_NPM_RUN] });
      const { stdout, stderr } = await runCheck({ apiUrl: fake.apiUrl });

      fake.requests.forEach(({ headers }) => {
        assert.equal(headers.authorization, `Bearer ${TOKEN}`);
        assert.equal(headers['x-github-api-version'], '2022-11-28');
      });
      assert.doesNotMatch(`${stdout}${stderr}`, new RegExp(TOKEN));
    });

    it('accepts an API URL with a trailing slash', async () => {
      const fake = await startFake({ runs: [SUCCESSFUL_NPM_RUN] });
      const { exitCode } = await runCheck({ apiUrl: `${fake.apiUrl}/` });

      assert.equal(exitCode, 0);
      assert.equal(fake.requests[0].path, '/actions/workflows');
    });
  });

  describe('on a bad answer', () => {
    it('fails when GitHub refuses to list the runs', async () => {
      const fake = await startFake({ failures: { [`GET ${RUNS_ROUTE}`]: 403 } });
      const { exitCode, stdout } = await runCheck({ apiUrl: fake.apiUrl });

      assert.equal(exitCode, 1);
      assert.equal(stdout, `FAIL GitHub answered 403 to GET /repos/${REPOSITORY}${RUNS_ROUTE}\n`);
    });

    it('fails when GitHub refuses the new issue, with an error in GitHub Actions', async () => {
      const fake = await startFake({ runs: [FAILED_NPM_RUN], failures: { 'POST /issues': 403 } });
      const { exitCode, stdout } = await runCheck({
        apiUrl: fake.apiUrl,
        env: { GITHUB_ACTIONS: 'true' }
      });

      assert.equal(exitCode, 1);
      assert.equal(
        stdout,
        `::error::FAIL GitHub answered 403 to POST /repos/${REPOSITORY}/issues\n`
      );
    });

    it('fails when GitHub does not answer', async () => {
      const { exitCode, stdout } = await runCheck({ apiUrl: await findClosedUrl() });

      assert.equal(exitCode, 1);
      assert.equal(
        stdout,
        `FAIL no answer from GitHub to GET /repos/${REPOSITORY}/actions/workflows, ECONNREFUSED\n`
      );
    });

    for (const [label, failures] of [
      ['a body that is not JSON', { 'GET /actions/workflows': '<html>' }],
      ['workflows that are not a list', { 'GET /actions/workflows': '{ "workflows": {} }' }],
      ['an answer without runs', { [`GET ${RUNS_ROUTE}`]: '{}' }],
      ['issues that are not a list', { 'GET /issues': '{ "items": [] }' }]
    ]) {
      it(`fails on ${label}`, async () => {
        const fake = await startFake({ runs: [FAILED_NPM_RUN], failures });
        const { exitCode, stdout } = await runCheck({ apiUrl: fake.apiUrl });

        assert.equal(exitCode, 1);
        assert.match(stdout, /^FAIL GitHub gave an unreadable answer to GET /);
        assert.deepEqual(writesOf(fake.requests), []);
      });
    }

    it('fails on a run without its URL', async () => {
      // JSON leaves out a field whose value is undefined.
      const runWithoutUrl = { ...FAILED_NPM_RUN, html_url: undefined };
      const fake = await startFake({ runs: [runWithoutUrl] });
      const { exitCode, stdout } = await runCheck({ apiUrl: fake.apiUrl });

      assert.equal(exitCode, 1);
      assert.equal(stdout, 'FAIL GitHub gave an unreadable run of npm\n');
      assert.deepEqual(writesOf(fake.requests), []);
    });

    it('fails on a new issue without a number', async () => {
      const fake = await startFake({ runs: [FAILED_NPM_RUN], failures: { 'POST /issues': '{}' } });
      const { exitCode, stdout } = await runCheck({ apiUrl: fake.apiUrl });

      assert.equal(exitCode, 1);
      assert.equal(
        stdout,
        `FAIL GitHub gave an unreadable answer to POST /repos/${REPOSITORY}/issues\n`
      );
    });
  });

  describe('on its usage', () => {
    for (const [label, params, message] of [
      ['no argument', { args: [] }, 'Give one repository, as owner/repo.'],
      ['two arguments', { args: [REPOSITORY, REPOSITORY] }, 'Give one repository, as owner/repo.'],
      ['a repository without an owner', { args: ['repo'] }, 'Give one repository, as owner/repo.'],
      ['a missing token', { env: { GITHUB_TOKEN: '' } }, 'Set GITHUB_TOKEN '],
      ['a run id that is not a number', { env: { RUN_ID: 'last' } }, 'Set RUN_ID ']
    ]) {
      it(`refuses ${label}, before any request`, async () => {
        const fake = await startFake();
        const { exitCode, stdout, stderr } = await runCheck({ apiUrl: fake.apiUrl, ...params });

        assert.equal(exitCode, 2);
        assert.equal(stdout, '');
        assert.ok(stderr.startsWith(message));
        assert.match(stderr, /\nUsage: /);
        assert.equal(fake.requests.length, 0);
      });
    }
  });
});
