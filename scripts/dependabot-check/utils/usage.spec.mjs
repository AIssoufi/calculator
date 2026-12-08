import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseUsage } from './usage.mjs';

const REPOSITORY = 'owner/repo';
const TOKEN = 'a-token';

describe('parseUsage', () => {
  it('reads the repository and the token', () => {
    assert.deepEqual(parseUsage({ args: [REPOSITORY], env: { GITHUB_TOKEN: TOKEN } }), {
      repository: REPOSITORY,
      token: TOKEN,
      runId: undefined
    });
  });

  it('reads the id of a run', () => {
    const usage = parseUsage({
      args: [REPOSITORY],
      env: { GITHUB_TOKEN: TOKEN, RUN_ID: '45654337112' }
    });

    assert.equal(usage.runId, '45654337112');
  });

  it('trims the id of a run', () => {
    const usage = parseUsage({ args: [REPOSITORY], env: { GITHUB_TOKEN: TOKEN, RUN_ID: ' 42\n' } });

    assert.equal(usage.runId, '42');
  });

  for (const runId of ['', '   ']) {
    it(`reads the blank RUN_ID ${JSON.stringify(runId)} of a run started by hand as none`, () => {
      const usage = parseUsage({ args: [REPOSITORY], env: { GITHUB_TOKEN: TOKEN, RUN_ID: runId } });

      assert.equal(usage.runId, undefined);
    });
  }

  for (const [label, args] of [
    ['no argument', []],
    ['two arguments', [REPOSITORY, REPOSITORY]],
    ['an empty repository', ['']],
    ['a repository without an owner', ['repo']],
    ['a repository with a blank', ['owner/my repo']],
    ['a repository with two slashes', ['owner/repo/more']],
    ['a repository that is not a text', [undefined]]
  ]) {
    it(`refuses ${label}`, () => {
      assert.deepEqual(parseUsage({ args, env: { GITHUB_TOKEN: TOKEN } }), {
        error: 'Give one repository, as owner/repo.'
      });
    });
  }

  for (const [label, env] of [
    ['a missing token', {}],
    ['an empty token', { GITHUB_TOKEN: '' }],
    ['a blank token', { GITHUB_TOKEN: '  ' }]
  ]) {
    it(`refuses ${label}`, () => {
      assert.match(parseUsage({ args: [REPOSITORY], env }).error, /^Set GITHUB_TOKEN /);
    });
  }

  for (const runId of ['abc', '-1', '0', '012', '1.5', '1e3', '42 43']) {
    it(`refuses the run id ${JSON.stringify(runId)}`, () => {
      const usage = parseUsage({ args: [REPOSITORY], env: { GITHUB_TOKEN: TOKEN, RUN_ID: runId } });

      assert.match(usage.error, /^Set RUN_ID /);
    });
  }
});
