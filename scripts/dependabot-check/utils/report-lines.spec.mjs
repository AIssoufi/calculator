import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ALERT_ACTIONS, ECOSYSTEMS, RUN_OUTCOMES } from '../constants.mjs';
import { formatReportLine } from './report-lines.mjs';

const [NPM, GITHUB_ACTIONS] = ECOSYSTEMS;
const RUN_URL = 'https://github.com/owner/repo/actions/runs/1';
const RUN = Object.freeze({ html_url: RUN_URL, conclusion: 'failure' });

describe('formatReportLine', () => {
  it('says when the ecosystem has no weekly run yet', () => {
    assert.equal(
      formatReportLine({ ecosystem: NPM }),
      'npm: no weekly run of Dependabot Updates yet'
    );
  });

  for (const [action, done] of [
    [ALERT_ACTIONS.open, 'opened'],
    [ALERT_ACTIONS.comment, 'commented on'],
    [ALERT_ACTIONS.none, 'already reported on']
  ]) {
    it(`says that a failed run ${done} the issue`, () => {
      const line = formatReportLine({
        ecosystem: GITHUB_ACTIONS,
        run: RUN,
        outcome: RUN_OUTCOMES.failed,
        action,
        issueNumber: 12
      });

      assert.equal(line, `GitHub Actions: the last weekly run failed, ${done} #12: ${RUN_URL}`);
    });
  }

  it('says that a failed run failed, without an issue number', () => {
    const line = formatReportLine({ ecosystem: NPM, run: RUN, outcome: RUN_OUTCOMES.failed });

    assert.equal(line, `npm: the last weekly run failed: ${RUN_URL}`);
  });

  it('says that a run that succeeded closed the issue', () => {
    const line = formatReportLine({
      ecosystem: NPM,
      run: RUN,
      outcome: RUN_OUTCOMES.succeeded,
      action: ALERT_ACTIONS.close,
      issueNumber: 12
    });

    assert.equal(line, `npm: the last weekly run succeeded, closed #12: ${RUN_URL}`);
  });

  it('says that a run succeeded when no issue was open', () => {
    for (const params of [
      { action: ALERT_ACTIONS.none },
      { action: ALERT_ACTIONS.none, issueNumber: 12 }
    ]) {
      const line = formatReportLine({
        ecosystem: NPM,
        run: RUN,
        outcome: RUN_OUTCOMES.succeeded,
        ...params
      });

      assert.equal(line, `npm: the last weekly run succeeded: ${RUN_URL}`);
    }
  });

  for (const [label, run, state] of [
    ['a cancelled run', { html_url: RUN_URL, conclusion: 'cancelled' }, 'cancelled'],
    [
      'a run in progress',
      { html_url: RUN_URL, conclusion: null, status: 'in_progress' },
      'in_progress'
    ],
    ['a run without a state', { html_url: RUN_URL }, 'unknown']
  ]) {
    it(`says that ${label} tells nothing, with its state`, () => {
      const line = formatReportLine({
        ecosystem: NPM,
        run,
        outcome: RUN_OUTCOMES.other,
        action: ALERT_ACTIONS.none
      });

      assert.equal(
        line,
        `npm: the last weekly run tells nothing about the updates (${state}): ${RUN_URL}`
      );
    });
  }
});
