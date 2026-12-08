import { describe, expect, it } from 'vitest';

import type { Participant } from './types';
import { findHostName, getInitial, sortHostFirst, toColorProperty } from './utils';

/** Builds a participant of a session, a guest unless told otherwise. */
const buildParticipant = (overrides: Partial<Participant> = {}): Participant => ({
  id: 'guest',
  name: 'Sarah',
  color: 'peer-1',
  isHost: false,
  isConnected: true,
  ...overrides
});

describe('toColorProperty', () => {
  it('names the variable of the host in white', () => {
    expect(toColorProperty('ink')).toBe('--ink');
  });

  it('names the variable of a guest color', () => {
    expect(toColorProperty('peer-3')).toBe('--peer-3');
  });
});

describe('getInitial', () => {
  it('gives the first letter in capitals', () => {
    expect(getInitial('sarah')).toBe('S');
  });

  it('keeps the accent of the first letter', () => {
    expect(getInitial('élodie')).toBe('É');
  });

  it('keeps a character outside the basic plane whole', () => {
    expect(getInitial('😀 Karim')).toBe('😀');
  });

  it('leaves out the spaces around the name', () => {
    expect(getInitial('  zoé ')).toBe('Z');
  });

  it('gives an empty text for an empty name, or one of spaces only', () => {
    expect(getInitial('')).toBe('');
    expect(getInitial('   ')).toBe('');
  });
});

describe('sortHostFirst', () => {
  it('puts the host first and keeps the order of the others', () => {
    const karim = buildParticipant({ id: 'karim', name: 'Karim', color: 'peer-2' });
    const sarah = buildParticipant({ id: 'sarah' });
    const adam = buildParticipant({ id: 'adam', name: 'Adam', color: 'ink', isHost: true });

    expect(sortHostFirst([karim, adam, sarah])).toEqual([adam, karim, sarah]);
  });

  it('gives an empty list for no participant', () => {
    expect(sortHostFirst([])).toEqual([]);
  });

  it('keeps a list without a host as it is', () => {
    const sarah = buildParticipant();

    expect(sortHostFirst([sarah])).toEqual([sarah]);
  });
});

describe('findHostName', () => {
  it('gives the first name of the host wherever it is in the list', () => {
    const adam = buildParticipant({ id: 'adam', name: 'Adam', color: 'ink', isHost: true });

    expect(findHostName([buildParticipant(), adam])).toBe('Adam');
  });

  it('gives null without a host', () => {
    expect(findHostName([buildParticipant()])).toBeNull();
  });

  it('gives null for no participant', () => {
    expect(findHostName([])).toBeNull();
  });
});
