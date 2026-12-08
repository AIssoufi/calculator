import { describe, expect, it } from 'vitest';

import type { KeyId } from '../../../calculator/types';
import { EMPTY_CALCULATOR, stateAfter } from '../../client/testUtils';
import { selectAnnouncement } from './utils';

/** The announcement after keys pressed from the empty calculator. */
const announceAfter = (keys: readonly KeyId[]) =>
  selectAnnouncement({ calculator: stateAfter(keys) });

describe('selectAnnouncement', () => {
  it('says the result of a calculation, as the screen writes it', () => {
    expect(announceAfter(['digit-2', 'operator-+', 'digit-3', 'equals'])).toBe('5');
  });

  it('writes a result in French, its decimal comma and its thousands apart', () => {
    expect(
      announceAfter([
        'digit-1',
        'digit-2',
        'digit-5',
        'digit-0',
        'operator-*',
        'digit-1',
        'digit-2',
        'equals'
      ])
    ).toMatch(/^15\s000$/);
    expect(announceAfter(['digit-1', 'operator-/', 'digit-4', 'equals'])).toBe('0,25');
  });

  it('says the error of a division by zero', () => {
    expect(announceAfter(['digit-1', 'operator-/', 'digit-0', 'equals'])).toBe('Erreur');
  });

  it.each([
    ['the empty calculator', []],
    ['a number typed', ['digit-4', 'digit-2']],
    ['an operator armed', ['digit-4', 'operator-*']],
    ['the next number after a result', ['digit-2', 'operator-+', 'digit-3', 'equals', 'digit-7']]
  ] as const)('says nothing for %s', (_, keys) => {
    expect(announceAfter(keys)).toBe('');
  });

  it('says nothing for the state of a session that has just started', () => {
    expect(selectAnnouncement({ calculator: EMPTY_CALCULATOR })).toBe('');
  });
});
