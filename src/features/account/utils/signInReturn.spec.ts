import { readSignInReturn, toLocalAddress } from './signInReturn';

const SITE = 'https://calculator.issoufi.fr';

describe('readSignInReturn', () => {
  it('reads the service of a refused sign-in and cleans the address', () => {
    expect(readSignInReturn(`${SITE}/?connexion=github&error=access_denied`)).toEqual({
      failedProvider: 'github',
      cleanedAddress: '/'
    });
  });

  it('keeps the rest of the address of the screen of origin', () => {
    expect(readSignInReturn(`${SITE}/compte?c=abc&connexion=google&error=x#note`)).toEqual({
      failedProvider: 'google',
      cleanedAddress: '/compte?c=abc#note'
    });
  });

  it('cleans an error without a service, as one of the state of the sign-in', () => {
    expect(readSignInReturn(`${SITE}/?error=state_mismatch`)).toEqual({
      failedProvider: null,
      cleanedAddress: '/'
    });
  });

  it.each(['facebook', '', 'GitHub'])('reads no service from connexion=%j', value => {
    expect(readSignInReturn(`${SITE}/?connexion=${value}`)).toEqual({
      failedProvider: null,
      cleanedAddress: '/'
    });
  });

  it('leaves an address without these parameters as it is', () => {
    expect(readSignInReturn(`${SITE}/?c=abc`)).toEqual({
      failedProvider: null,
      cleanedAddress: null
    });
    expect(readSignInReturn(`${SITE}/`)).toEqual({ failedProvider: null, cleanedAddress: null });
  });

  it.each(['', 'not an address', '/?connexion=github'])('reads nothing from %j', href => {
    expect(readSignInReturn(href)).toEqual({ failedProvider: null, cleanedAddress: null });
  });
});

describe('toLocalAddress', () => {
  it('keeps the path, the query and the hash, without the origin', () => {
    expect(toLocalAddress(new URL(`${SITE}/s/7f3a9c?c=abc#note`))).toBe('/s/7f3a9c?c=abc#note');
    expect(toLocalAddress(new URL(SITE))).toBe('/');
  });
});
