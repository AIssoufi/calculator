import type { KeyLight } from '../../../client/types';
import { getKeyLight, getLightStyle, getLitClassName } from './utils';

const PEER_LIGHT: KeyLight = { type: 'peer', color: 'peer-2', initial: 'K' };
const REFUSED_LIGHT: KeyLight = { type: 'refused' };

describe('getKeyLight', () => {
  const lights = { clear: PEER_LIGHT };

  it('finds the light of a key', () => {
    expect(getKeyLight({ lights, keyId: 'clear' })).toBe(PEER_LIGHT);
  });

  it.each(['equals', '', undefined])('gives nothing for the key %j, which is out', keyId => {
    expect(getKeyLight({ lights, keyId })).toBeUndefined();
  });
});

describe('getLitClassName', () => {
  it.each([
    { light: PEER_LIGHT, expected: 'e-key e-key--op is-armed is-peer' },
    { light: REFUSED_LIGHT, expected: 'e-key e-key--op is-armed is-refused' },
    { light: undefined, expected: 'e-key e-key--op is-armed' }
  ])('gives "$expected" and keeps the classes of the state', ({ light, expected }) => {
    expect(getLitClassName({ className: 'e-key e-key--op is-armed', light })).toBe(expected);
  });

  it('holds the class of the light alone for a key without classes', () => {
    expect(getLitClassName({ light: PEER_LIGHT })).toBe('is-peer');
    expect(getLitClassName({})).toBe('');
  });
});

describe('getLightStyle', () => {
  it('gives the color of the participant, white for the host', () => {
    expect(getLightStyle(PEER_LIGHT)).toEqual({ '--peer': 'var(--peer-2)' });
    expect(getLightStyle({ ...PEER_LIGHT, color: 'ink' })).toEqual({ '--peer': 'var(--ink)' });
  });

  it('gives no style to a refused key, nor to a key that is out', () => {
    expect(getLightStyle(REFUSED_LIGHT)).toBeUndefined();
    expect(getLightStyle()).toBeUndefined();
  });
});
