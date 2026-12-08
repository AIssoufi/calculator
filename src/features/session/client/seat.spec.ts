import { describe, expect, it, vi } from 'vitest';

import { SEAT_STORAGE_KEY_PREFIX } from './constants';
import { createRandomId, forgetSeat, readSeat, type SeatStorage, writeSeat } from './seat';
import { SECRET, SESSION_ID, createSeatStorage } from './testUtils';

/** The key of the seat of the session of the tests. */
const STORAGE_KEY = `${SEAT_STORAGE_KEY_PREFIX}${SESSION_ID}`;

/** A storage that the browser refuses: each call throws. */
const createRefusedStorage = (): SeatStorage => ({
  getItem: () => {
    throw new DOMException('denied', 'SecurityError');
  },
  setItem: () => {
    throw new DOMException('full', 'QuotaExceededError');
  },
  removeItem: () => {
    throw new DOMException('denied', 'SecurityError');
  }
});

describe('createRandomId', () => {
  it('makes 22 characters of base64url', () => {
    expect(createRandomId()).toMatch(/^[A-Za-z0-9_-]{22}$/);
  });

  it('makes a new one each time', () => {
    expect(createRandomId()).not.toBe(createRandomId());
  });

  it('writes the bytes in base64url, without padding', () => {
    vi.spyOn(crypto, 'getRandomValues').mockImplementation(array => {
      (array as Uint8Array).fill(255);

      return array;
    });

    expect(createRandomId()).toBe('_____________________w');

    vi.restoreAllMocks();
  });
});

describe('readSeat', () => {
  it('reads a stored seat', () => {
    const storage = createSeatStorage({
      [STORAGE_KEY]: JSON.stringify({ secret: SECRET, name: 'Karim', hostName: 'Adam' })
    });

    expect(readSeat({ storage, sessionId: SESSION_ID })).toEqual({
      secret: SECRET,
      name: 'Karim',
      hostName: 'Adam'
    });
  });

  it('cleans the stored first names', () => {
    const storage = createSeatStorage({
      [STORAGE_KEY]: JSON.stringify({ secret: SECRET, name: '  Karim  ', hostName: '' })
    });

    expect(readSeat({ storage, sessionId: SESSION_ID })).toEqual({
      secret: SECRET,
      name: 'Karim',
      hostName: null
    });
  });

  it('reads a seat without first names', () => {
    const storage = createSeatStorage({ [STORAGE_KEY]: JSON.stringify({ secret: SECRET }) });

    expect(readSeat({ storage, sessionId: SESSION_ID })).toEqual({
      secret: SECRET,
      name: null,
      hostName: null
    });
  });

  it('reads when the tab entered the session', () => {
    const storage = createSeatStorage({
      [STORAGE_KEY]: JSON.stringify({ secret: SECRET, name: 'Karim', hostName: null, joinedAt: 0 })
    });

    expect(readSeat({ storage, sessionId: SESSION_ID })).toEqual({
      secret: SECRET,
      name: 'Karim',
      hostName: null,
      joinedAt: 0
    });
  });

  it.each([
    ['a negative time', -1],
    ['a time with a fraction', 1.5],
    ['a time past the safe integers', Number.MAX_SAFE_INTEGER + 2],
    ['a text', '1765000000000'],
    ['null', null]
  ])('reads a seat without its time of arrival from %s', (_, joinedAt) => {
    const storage = createSeatStorage({
      [STORAGE_KEY]: JSON.stringify({ secret: SECRET, name: 'Karim', joinedAt })
    });

    expect(readSeat({ storage, sessionId: SESSION_ID })).toEqual({
      secret: SECRET,
      name: 'Karim',
      hostName: null
    });
  });

  it('reads nothing for another session', () => {
    const storage = createSeatStorage({ [STORAGE_KEY]: JSON.stringify({ secret: SECRET }) });

    expect(readSeat({ storage, sessionId: 'another-session-id-0000' })).toBeNull();
  });

  it.each([
    ['nothing', null],
    ['a text that is not JSON', '{"secret":'],
    ['null', 'null'],
    ['a list', JSON.stringify([SECRET])],
    ['no secret', JSON.stringify({ name: 'Karim' })],
    ['a short secret', JSON.stringify({ secret: 'abc' })],
    ['a secret that is not a text', JSON.stringify({ secret: 42 })]
  ])('reads no seat from %s', (_, text) => {
    const storage = createSeatStorage(text === null ? {} : { [STORAGE_KEY]: text });

    expect(readSeat({ storage, sessionId: SESSION_ID })).toBeNull();
  });

  it('reads no seat without a storage', () => {
    expect(readSeat({ storage: null, sessionId: SESSION_ID })).toBeNull();
  });

  it('reads no seat from a storage the browser refuses', () => {
    expect(readSeat({ storage: createRefusedStorage(), sessionId: SESSION_ID })).toBeNull();
  });
});

describe('writeSeat', () => {
  it('keeps a seat that readSeat reads back', () => {
    const storage = createSeatStorage();
    const seat = { secret: SECRET, name: 'Karim', hostName: 'Adam' };

    writeSeat({ storage, sessionId: SESSION_ID, seat });

    expect(readSeat({ storage, sessionId: SESSION_ID })).toEqual(seat);
  });

  it('does nothing without a storage', () => {
    expect(() =>
      writeSeat({
        storage: null,
        sessionId: SESSION_ID,
        seat: { secret: SECRET, name: null, hostName: null }
      })
    ).not.toThrow();
  });

  it('keeps nothing in a full storage, without failing', () => {
    expect(() =>
      writeSeat({
        storage: createRefusedStorage(),
        sessionId: SESSION_ID,
        seat: { secret: SECRET, name: null, hostName: null }
      })
    ).not.toThrow();
  });
});

describe('forgetSeat', () => {
  it('removes the seat of the session alone', () => {
    const otherKey = `${SEAT_STORAGE_KEY_PREFIX}other`;
    const storage = createSeatStorage({
      [STORAGE_KEY]: JSON.stringify({ secret: SECRET }),
      [otherKey]: JSON.stringify({ secret: SECRET })
    });

    forgetSeat({ storage, sessionId: SESSION_ID });

    expect(storage.getItem(STORAGE_KEY)).toBeNull();
    expect(storage.getItem(otherKey)).not.toBeNull();
  });

  it('does nothing without a storage or with a refused one', () => {
    expect(() => forgetSeat({ storage: null, sessionId: SESSION_ID })).not.toThrow();
    expect(() =>
      forgetSeat({ storage: createRefusedStorage(), sessionId: SESSION_ID })
    ).not.toThrow();
  });
});
