import { SIGNED_IN_FLAG_KEY } from '../constants';
import { refuseLocalStorage } from '../testUtils';
import type { AccountStorage } from '../types';
import { canSignIn, clearSignedInFlag, readSignedInFlag, writeSignedInFlag } from './storage';

/** A storage in memory, as `localStorage`. */
const createStorage = (entries: Record<string, string> = {}): AccountStorage => {
  const values = new Map(Object.entries(entries));

  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
    removeItem: key => {
      values.delete(key);
    }
  };
};

/** A storage that the browser refuses: every call throws, as in some private windows. */
const refusedStorage: AccountStorage = {
  getItem: () => {
    throw new Error('SecurityError');
  },
  setItem: () => {
    throw new Error('QuotaExceededError');
  },
  removeItem: () => {
    throw new Error('SecurityError');
  }
};

describe('the flag of a sign-in', () => {
  it('is not set for a visitor who never signed in', () => {
    expect(readSignedInFlag(createStorage())).toBe(false);
  });

  it('is set by a sign-in and taken away by a sign-out', () => {
    const storage = createStorage();

    writeSignedInFlag(storage);
    expect(readSignedInFlag(storage)).toBe(true);
    expect(storage.getItem(SIGNED_IN_FLAG_KEY)).toBe('1');

    clearSignedInFlag(storage);
    expect(readSignedInFlag(storage)).toBe(false);
  });

  it.each(['0', 'true', '', ' 1'])('is not set by another value, %j', value => {
    expect(readSignedInFlag(createStorage({ [SIGNED_IN_FLAG_KEY]: value }))).toBe(false);
  });

  it('is cleared by an empty value in a storage without removeItem', () => {
    const { getItem, setItem } = createStorage({ [SIGNED_IN_FLAG_KEY]: '1' });
    const storage: AccountStorage = { getItem, setItem };

    clearSignedInFlag(storage);

    expect(readSignedInFlag(storage)).toBe(false);
    expect(storage.getItem(SIGNED_IN_FLAG_KEY)).toBe('');
  });

  it('is not set without a storage, and writing or clearing it does nothing', () => {
    expect(readSignedInFlag(null)).toBe(false);
    expect(() => writeSignedInFlag(null)).not.toThrow();
    expect(() => clearSignedInFlag(null)).not.toThrow();
  });

  it('is not set when the storage refuses, and writing or clearing it never throws', () => {
    expect(readSignedInFlag(refusedStorage)).toBe(false);
    expect(() => writeSignedInFlag(refusedStorage)).not.toThrow();
    expect(() => clearSignedInFlag(refusedStorage)).not.toThrow();
  });
});

describe('canSignIn (#323)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('is true in a browser that gives a local storage, as the page of the tests', () => {
    expect(canSignIn()).toBe(true);
    expect(canSignIn({ localStorage: createStorage() })).toBe(true);
  });

  it('is false where reading the local storage throws, as the browser blocks it', () => {
    const scope = {
      get localStorage(): Storage {
        throw new DOMException('The operation is insecure.', 'SecurityError');
      }
    };

    expect(canSignIn(scope)).toBe(false);
  });

  it('is false in the page once the browser refuses its storage', () => {
    refuseLocalStorage();

    expect(canSignIn()).toBe(false);
  });

  it.each([{}, { localStorage: undefined }, { localStorage: null as unknown as Storage }])(
    'is false in a scope without a local storage, %j',
    scope => {
      expect(canSignIn(scope)).toBe(false);
    }
  );
});
