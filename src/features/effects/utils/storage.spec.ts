import { createMemoryStorage } from '../../history/testUtils';
import type { EffectsSetting } from '../types';
import { readEffectsSetting, writeEffectsSetting } from './storage';

/** A storage that the browser refuses, as with the storage of sites blocked. */
const refusedStorage = {
  getItem: () => {
    throw new DOMException('Blocked', 'SecurityError');
  },
  setItem: () => {
    throw new DOMException('Full', 'QuotaExceededError');
  }
};

describe('readEffectsSetting', () => {
  it.each(['full', 'soft', 'off'] as const)('reads the setting %j', setting => {
    expect(readEffectsSetting(createMemoryStorage({ 'calculator.effects': setting }))).toBe(
      setting
    );
  });

  it('follows the system without a stored choice', () => {
    expect(readEffectsSetting(createMemoryStorage())).toBeNull();
  });

  it.each(['', 'Plein', 'FULL', ' full', 'loud', '1', 'null', '{"setting":"soft"}', 'toString'])(
    'follows the system for the corrupt value %j',
    value => {
      expect(readEffectsSetting(createMemoryStorage({ 'calculator.effects': value }))).toBeNull();
    }
  );

  it('follows the system without a storage, or with one the browser refuses', () => {
    expect(readEffectsSetting(null)).toBeNull();
    expect(readEffectsSetting(refusedStorage)).toBeNull();
  });
});

describe('writeEffectsSetting', () => {
  it.each(['full', 'soft', 'off'] as const)('keeps the setting %j', setting => {
    const storage = createMemoryStorage();

    expect(writeEffectsSetting({ storage, setting })).toBe(true);
    expect(storage.items.get('calculator.effects')).toBe(setting);
    expect(readEffectsSetting(storage)).toBe(setting);
  });

  it.each([null, undefined, 'loud', ''])('writes nothing for the unknown setting %j', setting => {
    const storage = createMemoryStorage({ 'calculator.effects': 'soft' });

    expect(writeEffectsSetting({ storage, setting: setting as unknown as EffectsSetting })).toBe(
      false
    );
    expect(storage.items.get('calculator.effects')).toBe('soft');
  });

  it('keeps the choice for the visit only without a storage, or with a full one', () => {
    expect(writeEffectsSetting({ storage: null, setting: 'off' })).toBe(false);
    expect(writeEffectsSetting({ storage: refusedStorage, setting: 'off' })).toBe(false);
  });
});
