import { buildSignInAddresses } from './signInAddresses';
import { readSignInReturn } from './signInReturn';

const SITE = 'https://calculator.issoufi.fr';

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

  it('sends a visitor who opened « Mon compte » there, whatever the calculator shows (#260)', () => {
    expect(
      buildSignInAddresses({ provider: 'github', href: `${SITE}/?c=abc#x`, returnsToAccount: true })
    ).toEqual({ callbackURL: '/compte', errorCallbackURL: '/compte?connexion=github' });
  });

  it('asks for a refusal that reads back as « Mon compte » alone, which the start of the account recognizes', () => {
    const { errorCallbackURL } = buildSignInAddresses({
      provider: 'github',
      href: `${SITE}/?c=abc#x`,
      returnsToAccount: true
    });

    expect(readSignInReturn(`${SITE}${errorCallbackURL}&error=access_denied`)).toEqual({
      failedProvider: 'github',
      cleanedAddress: '/compte'
    });
  });

  it('sends the user back to the screen of origin when the account is not asked for', () => {
    expect(
      buildSignInAddresses({
        provider: 'google',
        href: `${SITE}/s/7f3a9c`,
        returnsToAccount: false
      })
    ).toEqual({ callbackURL: '/s/7f3a9c', errorCallbackURL: '/s/7f3a9c?connexion=google' });
  });
});
