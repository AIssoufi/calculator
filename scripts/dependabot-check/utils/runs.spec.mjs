import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ECOSYSTEMS, RUN_OUTCOMES } from '../constants.mjs';
import { findLastWeeklyRun, getRunOutcome, isReadableRun, isWeeklyRunOf } from './runs.mjs';

const [NPM, GITHUB_ACTIONS] = ECOSYSTEMS;

/** A run of Dependabot Updates, as the API gives it, with the given title and creation time. */
const createRun = ({ title, createdAt = '2026-12-02T16:04:39Z', conclusion = 'success' }) => ({
  id: 1,
  display_title: title,
  html_url: 'https://github.com/owner/repo/actions/runs/1',
  created_at: createdAt,
  conclusion
});

describe('isWeeklyRunOf', () => {
  for (const title of [
    'npm_and_yarn in /. - Update #1749383534',
    'npm_and_yarn in / - Update #1',
    'npm_and_yarn in /app - Update #1'
  ]) {
    it(`reads "${title}" as a weekly npm run`, () => {
      assert.equal(isWeeklyRunOf({ run: createRun({ title }), ecosystem: NPM }), true);
    });
  }

  it('reads a weekly run of GitHub Actions', () => {
    const run = createRun({ title: 'github_actions in /. - Update #1749383585' });

    assert.equal(isWeeklyRunOf({ run, ecosystem: GITHUB_ACTIONS }), true);
    assert.equal(isWeeklyRunOf({ run, ecosystem: NPM }), false);
  });

  for (const title of [
    'npm_and_yarn in / for jsdom - Update #1767956213',
    'npm_and_yarn in / for @reduxjs/toolkit, react-redux - Update #1767956203',
    'github_actions in / for pnpm/action-setup - Update #1749383700'
  ]) {
    it(`leaves out the refresh of one pull request, "${title}"`, () => {
      const run = createRun({ title });

      assert.equal(isWeeklyRunOf({ run, ecosystem: NPM }), false);
      assert.equal(isWeeklyRunOf({ run, ecosystem: GITHUB_ACTIONS }), false);
    });
  }

  for (const [label, run] of [
    ['a title of another ecosystem', createRun({ title: 'bundler in /. - Update #1' })],
    ['a title that only contains the ecosystem', createRun({ title: 'x npm_and_yarn in /. - ' })],
    ['an empty title', createRun({ title: '' })],
    ['a title that is not a text', { display_title: 42 }],
    ['a run without a title', {}],
    ['null', null],
    ['undefined', undefined],
    ['a text', 'npm_and_yarn in /. - Update #1']
  ]) {
    it(`refuses ${label}`, () => {
      assert.equal(isWeeklyRunOf({ run, ecosystem: NPM }), false);
    });
  }
});

describe('findLastWeeklyRun', () => {
  const older = createRun({
    title: 'npm_and_yarn in /. - Update #1',
    createdAt: '2026-11-25T16:29:02Z'
  });
  const newer = createRun({
    title: 'npm_and_yarn in /. - Update #2',
    createdAt: '2026-12-02T16:04:39Z'
  });
  const refresh = createRun({
    title: 'npm_and_yarn in / for jsdom - Update #3',
    createdAt: '2026-12-08T00:30:23Z'
  });
  const otherEcosystem = createRun({
    title: 'github_actions in /. - Update #4',
    createdAt: '2026-12-09T16:04:39Z'
  });

  it('gives the weekly run created last, whatever the order of the list', () => {
    assert.equal(findLastWeeklyRun({ runs: [older, newer], ecosystem: NPM }), newer);
    assert.equal(findLastWeeklyRun({ runs: [newer, older], ecosystem: NPM }), newer);
  });

  it('skips newer refreshes of pull requests and runs of the other ecosystem', () => {
    const runs = [otherEcosystem, refresh, newer, older];

    assert.equal(findLastWeeklyRun({ runs, ecosystem: NPM }), newer);
    assert.equal(findLastWeeklyRun({ runs, ecosystem: GITHUB_ACTIONS }), otherEcosystem);
  });

  it('keeps the first of two runs created at the same time', () => {
    const twin = { ...newer, id: 2 };

    assert.equal(findLastWeeklyRun({ runs: [newer, twin], ecosystem: NPM }), newer);
  });

  for (const [label, runs] of [
    ['an empty list', []],
    ['a list without a weekly run', [refresh, otherEcosystem]],
    ['a list of values that are not runs', [null, 1, 'run']],
    ['null', null],
    ['an object', { workflow_runs: [newer] }]
  ]) {
    it(`gives undefined for ${label}`, () => {
      assert.equal(findLastWeeklyRun({ runs, ecosystem: NPM }), undefined);
    });
  }
});

describe('isReadableRun', () => {
  it('accepts a run with its URL and its creation time', () => {
    assert.equal(isReadableRun(createRun({ title: 'npm_and_yarn in /. - Update #1' })), true);
  });

  for (const [label, run] of [
    ['a run without a URL', { created_at: '2026-12-02T16:04:39Z' }],
    ['a run with an empty URL', { html_url: '', created_at: '2026-12-02T16:04:39Z' }],
    ['a run with a URL that is not a text', { html_url: 1, created_at: '2026-12-02T16:04:39Z' }],
    ['a run without a creation time', { html_url: 'https://github.com/run' }],
    ['a run with an empty creation time', { html_url: 'https://github.com/run', created_at: '' }],
    ['null', null],
    ['undefined', undefined]
  ]) {
    it(`refuses ${label}`, () => {
      assert.equal(isReadableRun(run), false);
    });
  }
});

describe('getRunOutcome', () => {
  for (const conclusion of ['failure', 'timed_out', 'startup_failure']) {
    it(`reads ${conclusion} as a failed run`, () => {
      assert.equal(getRunOutcome({ conclusion }), RUN_OUTCOMES.failed);
    });
  }

  it('reads success as a run that succeeded', () => {
    assert.equal(getRunOutcome({ conclusion: 'success' }), RUN_OUTCOMES.succeeded);
  });

  for (const [label, run] of [
    ['a cancelled run', { conclusion: 'cancelled' }],
    ['a skipped run', { conclusion: 'skipped' }],
    ['a neutral run', { conclusion: 'neutral' }],
    ['a run in progress', { status: 'in_progress', conclusion: null }],
    ['a run without a conclusion', {}],
    ['a conclusion in capitals', { conclusion: 'FAILURE' }],
    ['null', null],
    ['undefined', undefined]
  ]) {
    it(`reads ${label} as telling nothing`, () => {
      assert.equal(getRunOutcome(run), RUN_OUTCOMES.other);
    });
  }
});
