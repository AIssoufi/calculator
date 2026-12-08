import { describe, expect, it } from 'vitest';

import { applyKey, isSameState, predictState } from './prediction';
import { EMPTY_CALCULATOR, stateAfter } from './testUtils';

describe('applyKey', () => {
  it('types a digit', () => {
    expect(applyKey({ state: EMPTY_CALCULATOR, key: 'digit-7' }).engine.entry).toBe('7');
  });

  it('clears the entry while there is one, as the session does', () => {
    const state = stateAfter(['digit-1', 'operator-+', 'digit-2']);
    const cleared = applyKey({ state, key: 'clear' });

    expect(cleared.engine.entry).toBe('');
    expect(cleared.engine.accumulator).toBe(1);
  });

  it('clears everything without an entry', () => {
    const state = stateAfter(['digit-1', 'operator-+']);

    expect(applyKey({ state, key: 'clear' })).toEqual(EMPTY_CALCULATOR);
  });
});

describe('predictState', () => {
  it('gives the confirmed state when no key waits', () => {
    const confirmed = stateAfter(['digit-4']);

    expect(predictState({ confirmed, pendingKeys: [] })).toBe(confirmed);
  });

  it('applies the waiting keys in their order over the confirmed state', () => {
    const confirmed = stateAfter(['digit-1', 'digit-2']);

    expect(predictState({ confirmed, pendingKeys: ['operator-+', 'digit-3', 'equals'] })).toEqual(
      stateAfter(['digit-1', 'digit-2', 'operator-+', 'digit-3', 'equals'])
    );
  });

  it('keeps a key of this browser over a key of another that arrived first', () => {
    const confirmed = stateAfter(['digit-9']);

    expect(predictState({ confirmed, pendingKeys: ['digit-1'] }).engine.entry).toBe('91');
  });
});

describe('isSameState', () => {
  it('tells that a state is itself', () => {
    expect(isSameState({ first: EMPTY_CALCULATOR, second: EMPTY_CALCULATOR })).toBe(true);
  });

  it('tells that a copy received from the session is the same', () => {
    const state = stateAfter(['digit-5', 'operator-*', 'digit-2']);

    expect(isSameState({ first: state, second: structuredClone(state) })).toBe(true);
  });

  it('tells that two states apart are not the same', () => {
    expect(isSameState({ first: stateAfter(['digit-5']), second: stateAfter(['digit-6']) })).toBe(
      false
    );
  });
});
