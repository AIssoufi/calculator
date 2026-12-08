import { describe, expect, it } from 'vitest';

import { ANONYMOUS_CONNECTING_TITLE } from './constants';
import { getConnectingTitle } from './utils';

describe('getConnectingTitle', () => {
  it('elides « de » before a vowel, as the mockup writes it', () => {
    expect(getConnectingTitle('Adam')).toBe("Connexion à la session d'Adam…");
  });

  it.each(['Élodie', 'Inès', 'Hugo', 'yasmine', 'Œdipe'])('elides « de » before %s', name => {
    expect(getConnectingTitle(name)).toBe(`Connexion à la session d'${name}…`);
  });

  it('keeps « de » before a consonant', () => {
    expect(getConnectingTitle('Sarah')).toBe('Connexion à la session de Sarah…');
  });

  it('keeps « de » before a character that is no letter', () => {
    expect(getConnectingTitle('42')).toBe('Connexion à la session de 42…');
  });

  it.each([
    ['no host', null],
    ['an empty first name', '']
  ])('gives the title without a name for %s', (_, hostName) => {
    expect(getConnectingTitle(hostName)).toBe(ANONYMOUS_CONNECTING_TITLE);
  });
});
