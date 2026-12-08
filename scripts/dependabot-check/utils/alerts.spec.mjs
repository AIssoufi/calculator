import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ALERT_ACTIONS, ECOSYSTEMS, RUN_OUTCOMES } from '../constants.mjs';
import {
  decideAlertAction,
  findLatestAlert,
  formatAlertBody,
  formatFailureComment,
  formatRunLink,
  formatRunTime,
  formatSuccessComment,
  getAlertTitle,
  isRunMentioned
} from './alerts.mjs';

const [NPM, GITHUB_ACTIONS] = ECOSYSTEMS;
const RUN_URL = 'https://github.com/owner/repo/actions/runs/45654337112';

const RUN = Object.freeze({
  display_title: 'npm_and_yarn in /. - Update #1730660756',
  html_url: RUN_URL,
  created_at: '2026-11-25T16:29:02Z'
});

const RUN_LINK = `[npm_and_yarn in /. - Update #1730660756](${RUN_URL})`;

describe('getAlertTitle', () => {
  it('names the ecosystem', () => {
    assert.equal(getAlertTitle(NPM), 'Dependabot npm updates failed');
    assert.equal(getAlertTitle(GITHUB_ACTIONS), 'Dependabot GitHub Actions updates failed');
  });
});

describe('findLatestAlert', () => {
  const title = getAlertTitle(NPM);
  const older = { number: 3, title, state: 'closed' };
  const newer = { number: 12, title, state: 'open' };

  it('gives the issue with the highest number, whatever the order of the list', () => {
    assert.equal(findLatestAlert({ issues: [older, newer], title }), newer);
    assert.equal(findLatestAlert({ issues: [newer, older], title }), newer);
  });

  it('gives a closed issue when it is the latest', () => {
    const closed = { ...newer, state: 'closed' };

    assert.equal(findLatestAlert({ issues: [older, closed], title }), closed);
  });

  it('skips the issues of another title, pull requests and values that are not issues', () => {
    const issues = [
      { number: 20, title: getAlertTitle(GITHUB_ACTIONS), state: 'open' },
      { number: 21, title, state: 'open', pull_request: {} },
      { number: 22, title: `${title} again`, state: 'open' },
      null,
      'issue',
      older
    ];

    assert.equal(findLatestAlert({ issues, title }), older);
  });

  for (const [label, issues] of [
    ['an empty list', []],
    ['null', null],
    ['an object', { items: [newer] }]
  ]) {
    it(`gives undefined for ${label}`, () => {
      assert.equal(findLatestAlert({ issues, title }), undefined);
    });
  }
});

describe('isRunMentioned', () => {
  it('finds the URL of the run in any of the texts', () => {
    assert.equal(isRunMentioned({ run: RUN, texts: ['nothing', `see ${RUN_LINK}.`] }), true);
    assert.equal(isRunMentioned({ run: RUN, texts: [`${RUN_URL}`] }), true);
  });

  it('does not take the URL of a run whose id starts with the same digits', () => {
    const shorterRun = { html_url: 'https://github.com/owner/repo/actions/runs/4565433711' };

    assert.equal(isRunMentioned({ run: shorterRun, texts: [RUN_LINK] }), false);
  });

  it('reads the URL as text, not as a pattern', () => {
    const run = { html_url: 'https://github.com/o/r/actions/runs/1' };

    assert.equal(isRunMentioned({ run, texts: ['https://githubXcom/o/r/actions/runs/1'] }), false);
  });

  it('skips texts that are not texts', () => {
    assert.equal(isRunMentioned({ run: RUN, texts: [null, undefined, 42, {}] }), false);
  });

  for (const [label, run] of [
    ['a run without a URL', {}],
    ['a run with an empty URL', { html_url: '' }],
    ['null', null]
  ]) {
    it(`gives false for ${label}`, () => {
      assert.equal(isRunMentioned({ run, texts: [RUN_LINK, ''] }), false);
    });
  }

  it('gives false without texts', () => {
    assert.equal(isRunMentioned({ run: RUN, texts: [] }), false);
  });
});

describe('decideAlertAction', () => {
  const openAlert = { number: 12, state: 'open' };
  const closedAlert = { number: 12, state: 'closed' };

  for (const [label, params, expected] of [
    ['a failed run without an issue opens one', { alert: undefined }, ALERT_ACTIONS.open],
    [
      'a failed run after a closed issue opens another one',
      { alert: closedAlert },
      ALERT_ACTIONS.open
    ],
    ['a new failed run comments on the open issue', { alert: openAlert }, ALERT_ACTIONS.comment],
    [
      'a failed run already on the open issue changes nothing',
      { alert: openAlert, isReported: true },
      ALERT_ACTIONS.none
    ],
    [
      'a failed run already on an issue closed since changes nothing',
      { alert: closedAlert, isReported: true },
      ALERT_ACTIONS.none
    ]
  ]) {
    it(label, () => {
      const action = decideAlertAction({
        outcome: RUN_OUTCOMES.failed,
        isReported: false,
        ...params
      });

      assert.equal(action, expected);
    });
  }

  it('a run that succeeded closes the open issue', () => {
    const action = decideAlertAction({
      outcome: RUN_OUTCOMES.succeeded,
      alert: openAlert,
      isReported: false
    });

    assert.equal(action, ALERT_ACTIONS.close);
  });

  for (const [label, alert] of [
    ['a closed issue', closedAlert],
    ['no issue', undefined],
    ['an issue of unknown state', { number: 12 }]
  ]) {
    it(`a run that succeeded changes nothing with ${label}`, () => {
      const action = decideAlertAction({
        outcome: RUN_OUTCOMES.succeeded,
        alert,
        isReported: false
      });

      assert.equal(action, ALERT_ACTIONS.none);
    });
  }

  for (const outcome of [RUN_OUTCOMES.other, undefined, 'unknown']) {
    it(`a run of outcome ${outcome} changes nothing, even with an open issue`, () => {
      assert.equal(
        decideAlertAction({ outcome, alert: openAlert, isReported: false }),
        ALERT_ACTIONS.none
      );
    });
  }
});

describe('formatRunTime', () => {
  it('writes the day and the minute in UTC', () => {
    assert.equal(formatRunTime(RUN), '2026-11-25 at 16:29 UTC');
  });

  it('converts a time with an offset to UTC', () => {
    assert.equal(
      formatRunTime({ created_at: '2026-11-25T17:29:02+01:00' }),
      '2026-11-25 at 16:29 UTC'
    );
  });

  for (const [label, run] of [
    ['a time that is not a date', { created_at: 'yesterday' }],
    ['a time that is not a text', { created_at: 1764088142000 }],
    ['a run without a time', {}],
    ['null', null]
  ]) {
    it(`writes an unknown time for ${label}`, () => {
      assert.equal(formatRunTime(run), 'an unknown time');
    });
  }
});

describe('formatRunLink', () => {
  it('names the link after the title of the run', () => {
    assert.equal(formatRunLink(RUN), RUN_LINK);
  });

  it('names the link after the workflow when the run has no title', () => {
    assert.equal(formatRunLink({ html_url: RUN_URL }), `[Dependabot Updates](${RUN_URL})`);
  });
});

describe('formatAlertBody', () => {
  it('links to the failed run, says what it stops and how the issue closes', () => {
    const body = formatAlertBody({ ecosystem: NPM, run: RUN });

    assert.equal(
      body,
      [
        'The last weekly run of Dependabot Updates for npm failed, ' +
          `on 2026-11-25 at 16:29 UTC: ${RUN_LINK}.`,
        'A failed run opens no pull request and shows only in the Actions tab, ' +
          'so the npm updates stop until a run succeeds. The log of the run tells why it failed.',
        'The Dependabot check workflow (`.github/workflows/dependabot-check.yml`) ' +
          'comments here on each new failed run, and closes this issue once a weekly run succeeds.'
      ].join('\n\n')
    );
    assert.equal(isRunMentioned({ run: RUN, texts: [body] }), true);
  });

  it('names the ecosystem', () => {
    assert.match(
      formatAlertBody({ ecosystem: GITHUB_ACTIONS, run: RUN }),
      /the GitHub Actions updates stop/
    );
  });
});

describe('formatFailureComment', () => {
  it('links to the new failed run', () => {
    assert.equal(
      formatFailureComment(RUN),
      `Another weekly run failed, on 2026-11-25 at 16:29 UTC: ${RUN_LINK}.`
    );
  });
});

describe('formatSuccessComment', () => {
  it('links to the run that succeeded and says the issue closes', () => {
    assert.equal(
      formatSuccessComment(RUN),
      `The weekly run of 2026-11-25 at 16:29 UTC succeeded: ${RUN_LINK}. Closing this issue.`
    );
  });
});
