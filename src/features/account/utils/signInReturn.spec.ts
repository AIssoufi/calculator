import { buildSignInAddresses, readSignInReturn } from './signInReturn';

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

describe('buildSignInAddresses', () => {
  it('sends the user back to the calculator, and a refusal with its service', () => {
    expect(buildSignInAddresses({ provider: 'github', href: `${SITE}/` })).toEqual({
      callbackURL: '/',
      errorCallbackURL: '/?connexion=github'
    });
  });

  it('sends the user back to a shared calculation, its link kept', () => {
    expect(buildSignInAddresses({ provider: 'google', href: `${SITE}/?c=abc%20def` })).toEqual({
      callbackURL: '/?c=abc%20def',
      errorCallbackURL: '/?c=abc+def&connexion=google'
    });
  });

  it('sends the user back to the invitation to a session (I30)', () => {
    expect(buildSignInAddresses({ provider: 'github', href: `${SITE}/s/7f3a9c` })).toEqual({
      callbackURL: '/s/7f3a9c',
      errorCallbackURL: '/s/7f3a9c?connexion=github'
    });
  });

  it('keeps the hash on a success, never on a refusal, which adds its query after it', () => {
    expect(buildSignInAddresses({ provider: 'github', href: `${SITE}/compte#x` })).toEqual({
      callbackURL: '/compte#x',
      errorCallbackURL: '/compte?connexion=github'
    });
  });

  it('drops the parameters of an earlier refusal', () => {
    expect(
      buildSignInAddresses({ provider: 'google', href: `${SITE}/?connexion=github&error=x` })
    ).toEqual({ callbackURL: '/', errorCallbackURL: '/?connexion=google' });
  });
});
