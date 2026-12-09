import { DISPLAY_NAME_MAX_LENGTH } from './constants';
import {
  getCallbackProvider,
  getFirstName,
  isAuthPath,
  normalizeDisplayName,
  normalizeSettings,
  withoutFields
} from './utils';

describe('withoutFields', () => {
  it('marks each field of the row as absent', () => {
    expect(
      withoutFields({ data: { name: 'Ada', image: 'x', scope: 'y' }, fields: ['image', 'scope'] })
    ).toEqual({ image: undefined, scope: undefined });
  });

  it('leaves out the fields the row does not hold', () => {
    expect(withoutFields({ data: { name: 'Ada' }, fields: ['image'] })).toEqual({});
  });

  it('marks a field that holds null or nothing', () => {
    expect(withoutFields({ data: { image: null }, fields: ['image'] })).toEqual({
      image: undefined
    });
    expect('image' in withoutFields({ data: { image: undefined }, fields: ['image'] })).toBe(true);
  });

  it('gives nothing for an empty row or no field', () => {
    expect(withoutFields({ data: {}, fields: ['image'] })).toEqual({});
    expect(withoutFields({ data: { image: 'x' }, fields: [] })).toEqual({});
  });
});

describe('normalizeDisplayName', () => {
  it('keeps one space between the words and none around them', () => {
    expect(normalizeDisplayName('  Ada \t  Lovelace\n')).toBe('Ada Lovelace');
  });

  it('allows as many characters as a session accepts, 30 (#310)', () => {
    expect(DISPLAY_NAME_MAX_LENGTH).toBe(30);
    expect(normalizeDisplayName('a'.repeat(31))).toBe('a'.repeat(30));
  });

  it('keeps a name of the most characters allowed', () => {
    const name = 'a'.repeat(DISPLAY_NAME_MAX_LENGTH);

    expect(normalizeDisplayName(name)).toBe(name);
  });

  it('cuts a longer name, without a space at its end', () => {
    expect(normalizeDisplayName('a'.repeat(DISPLAY_NAME_MAX_LENGTH + 1))).toHaveLength(
      DISPLAY_NAME_MAX_LENGTH
    );
    expect(normalizeDisplayName(`${'a'.repeat(DISPLAY_NAME_MAX_LENGTH - 1)} b`)).toBe(
      'a'.repeat(DISPLAY_NAME_MAX_LENGTH - 1)
    );
  });

  it('counts an emoji as one character', () => {
    const name = '🙂'.repeat(DISPLAY_NAME_MAX_LENGTH + 1);

    expect(Array.from(normalizeDisplayName(name) ?? '')).toHaveLength(DISPLAY_NAME_MAX_LENGTH);
  });

  it('gives nothing for an empty name or one of spaces', () => {
    expect(normalizeDisplayName('')).toBeUndefined();
    expect(normalizeDisplayName(' \n ')).toBeUndefined();
  });

  it.each([null, undefined, 42, {}, ['Ada']])('gives nothing for %j', value => {
    expect(normalizeDisplayName(value)).toBeUndefined();
  });
});

describe('getFirstName', () => {
  it('gives the first word of the full name', () => {
    expect(getFirstName('Adam Issoufi')).toBe('Adam');
    expect(getFirstName('  Ada   Lovelace ')).toBe('Ada');
  });

  it('gives a name of one word as it is', () => {
    expect(getFirstName('ada')).toBe('ada');
  });

  it.each(['', '   ', null, undefined, 7])('gives nothing for %j', value => {
    expect(getFirstName(value)).toBeUndefined();
  });
});

describe('getCallbackProvider', () => {
  it('gives the service of the callback route', () => {
    expect(getCallbackProvider({ path: '/callback/:id', params: { id: 'github' } })).toBe('github');
    expect(getCallbackProvider({ path: '/callback/google', params: { id: 'google' } })).toBe(
      'google'
    );
  });

  it('gives nothing outside the callback route', () => {
    expect(getCallbackProvider({ path: '/sign-in/social', params: { id: 'github' } })).toBe(
      undefined
    );
    expect(getCallbackProvider({ path: '/callback/', params: { id: 'github' } })).toBeUndefined();
  });

  it.each([{}, { id: '' }, { id: 7 }, null, 'github'])(
    'gives nothing for the parameters %j',
    params => {
      expect(getCallbackProvider({ path: '/callback/:id', params })).toBeUndefined();
    }
  );

  it('gives nothing without a context', () => {
    expect(getCallbackProvider(null)).toBeUndefined();
    expect(getCallbackProvider(undefined)).toBeUndefined();
    expect(getCallbackProvider({})).toBeUndefined();
  });
});

describe('isAuthPath', () => {
  it.each(['/api/auth', '/api/auth/', '/api/auth/get-session', '/api/auth/callback/github'])(
    'tells that %s belongs to Better Auth',
    pathname => {
      expect(isAuthPath(pathname)).toBe(true);
    }
  );

  it.each(['/api/authors', '/api/history', '/api', '/', '/compte', ''])(
    'tells that %s does not',
    pathname => {
      expect(isAuthPath(pathname)).toBe(false);
    }
  );
});

describe('normalizeSettings', () => {
  it('keeps the known settings alone, as the browser reads them back', () => {
    expect(normalizeSettings('{"effects":"soft","theme":"dark"}')).toBe('{"effects":"soft"}');
    expect(normalizeSettings('{"effects":"loud"}')).toBe('{"effects":null}');
    expect(normalizeSettings('{}')).toBe('{"effects":null}');
  });

  it('clears the settings once their sync turns off', () => {
    expect(normalizeSettings(null)).toBeNull();
  });

  it('leaves the column as it is for a value that is not the JSON text of an object', () => {
    for (const wrong of ['', 'soft', '[]', 'null', '{', 42, true, undefined, { effects: 'off' }]) {
      expect(normalizeSettings(wrong)).toBeUndefined();
    }
  });
});
