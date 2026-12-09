import { isSameSettings, parseAccountSettings, serializeAccountSettings } from './settings';

describe('parseAccountSettings', () => {
  it('reads each setting of the effects', () => {
    expect(parseAccountSettings('{"effects":"full"}')).toEqual({ effects: 'full' });
    expect(parseAccountSettings('{"effects":"soft"}')).toEqual({ effects: 'soft' });
    expect(parseAccountSettings('{"effects":"off"}')).toEqual({ effects: 'off' });
    expect(parseAccountSettings('{"effects":null}')).toEqual({ effects: null });
  });

  it('keeps the known settings alone, and reads an unknown value as none', () => {
    expect(parseAccountSettings('{"effects":"soft","theme":"dark"}')).toEqual({ effects: 'soft' });
    expect(parseAccountSettings('{"effects":"loud"}')).toEqual({ effects: null });
    expect(parseAccountSettings('{"effects":"SOFT"}')).toEqual({ effects: null });
    expect(parseAccountSettings('{"effects":1}')).toEqual({ effects: null });
    expect(parseAccountSettings('{"effects":"toString"}')).toEqual({ effects: null });
    expect(parseAccountSettings('{}')).toEqual({ effects: null });
  });

  it('reads nothing from what is not the JSON text of an object', () => {
    expect(parseAccountSettings('')).toBeNull();
    expect(parseAccountSettings('{')).toBeNull();
    expect(parseAccountSettings('[]')).toBeNull();
    expect(parseAccountSettings('null')).toBeNull();
    expect(parseAccountSettings('"soft"')).toBeNull();
    expect(parseAccountSettings('42')).toBeNull();
    expect(parseAccountSettings(null)).toBeNull();
    expect(parseAccountSettings(undefined)).toBeNull();
    expect(parseAccountSettings({ effects: 'soft' })).toBeNull();
  });
});

describe('serializeAccountSettings', () => {
  it('writes the known settings alone', () => {
    expect(serializeAccountSettings({ effects: 'off' })).toBe('{"effects":"off"}');
    expect(serializeAccountSettings({ effects: null })).toBe('{"effects":null}');
    expect(
      serializeAccountSettings({ effects: 'soft', theme: 'dark' } as unknown as { effects: 'soft' })
    ).toBe('{"effects":"soft"}');
  });

  it('writes an unknown or missing value as none', () => {
    expect(serializeAccountSettings({ effects: 'loud' as 'off' })).toBe('{"effects":null}');
    expect(serializeAccountSettings({})).toBe('{"effects":null}');
    expect(serializeAccountSettings(null)).toBe('{"effects":null}');
    expect(serializeAccountSettings(undefined)).toBe('{"effects":null}');
  });

  it('writes what it reads back the same', () => {
    const text = serializeAccountSettings({ effects: 'soft' });

    expect(serializeAccountSettings(parseAccountSettings(text))).toBe(text);
  });
});

describe('isSameSettings', () => {
  it('compares each setting', () => {
    expect(isSameSettings({ settings: { effects: 'soft' }, other: { effects: 'soft' } })).toBe(
      true
    );
    expect(isSameSettings({ settings: { effects: null }, other: { effects: null } })).toBe(true);
    expect(isSameSettings({ settings: { effects: 'soft' }, other: { effects: 'off' } })).toBe(
      false
    );
    expect(isSameSettings({ settings: { effects: null }, other: { effects: 'off' } })).toBe(false);
  });
});
