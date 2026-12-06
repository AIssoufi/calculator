import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { it } from 'node:test';
import { HANDOFF_TOKENS_STYLESHEET, TOKENS_STYLESHEET } from './constants.mjs';

/** Root of the repository, from this folder. */
const REPOSITORY_ROOT = join(import.meta.dirname, '..', '..');

// The app loads the tokens of the design handoff as they are: a new delivery of the designer is
// copied again with `cp`, never edited by hand (Q9 of REPONSES.md).
it(`${TOKENS_STYLESHEET} is a byte-identical copy of ${HANDOFF_TOKENS_STYLESHEET}`, () => {
  const tokens = readFileSync(join(REPOSITORY_ROOT, TOKENS_STYLESHEET));
  const handoffTokens = readFileSync(join(REPOSITORY_ROOT, HANDOFF_TOKENS_STYLESHEET));

  assert.ok(tokens.equals(handoffTokens), `copy ${HANDOFF_TOKENS_STYLESHEET} again`);
});
