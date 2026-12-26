import { describe, expect, it } from 'vitest';

import type { KeyId } from '../../../calculator/types';
import { EMPTY_CALCULATOR, stateAfter } from '../../client/testUtils';
import {
  CAN_CALCULATE_ANNOUNCEMENT,
  INITIAL_RIGHTS_MEMORY,
  READ_ONLY_ANNOUNCEMENT
} from './constants';
import type { Rights } from './types';
import { followRights, selectAnnouncement } from './utils';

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

describe('followRights', () => {
  const WATCHING: Rights = { isOnline: true, isReadOnly: true };
  const CALCULATING: Rights = { isOnline: true, isReadOnly: false };
  const OFFLINE: Rights = { isOnline: false, isReadOnly: false };

  /** The sentence after each of the rights, one after the other, from the arrival. */
  const announceEach = (steps: readonly Rights[]) => {
    let memory = INITIAL_RIGHTS_MEMORY;

    return steps.map(rights => {
      memory = followRights({ memory, ...rights });

      return memory.announcement;
    });
  };

  it('says nothing to a guest who joins and may calculate, even after a lost connection', () => {
    expect(announceEach([CALCULATING, OFFLINE, CALCULATING])).toEqual(['', '', '']);
  });

  it('says each change of the host, in both directions', () => {
    expect(announceEach([CALCULATING, WATCHING, CALCULATING, WATCHING])).toEqual([
      '',
      READ_ONLY_ANNOUNCEMENT,
      CAN_CALCULATE_ANNOUNCEMENT,
      READ_ONLY_ANNOUNCEMENT
    ]);
  });

  it('says again that it is read-only once the connection is back', () => {
    expect(announceEach([WATCHING, OFFLINE, OFFLINE, WATCHING])).toEqual([
      READ_ONLY_ANNOUNCEMENT,
      '',
      '',
      READ_ONLY_ANNOUNCEMENT
    ]);
  });

  it('says that a guest may calculate when the role changed while the connection was lost', () => {
    expect(announceEach([WATCHING, OFFLINE, CALCULATING, OFFLINE, CALCULATING])).toEqual([
      READ_ONLY_ANNOUNCEMENT,
      '',
      CAN_CALCULATE_ANNOUNCEMENT,
      '',
      ''
    ]);
  });

  it('gives the same memory while nothing changes', () => {
    const memory = followRights({ memory: INITIAL_RIGHTS_MEMORY, ...WATCHING });

    expect(followRights({ memory, ...WATCHING })).toBe(memory);
    expect(followRights({ memory: INITIAL_RIGHTS_MEMORY, ...CALCULATING })).toBe(
      INITIAL_RIGHTS_MEMORY
    );
  });
});
