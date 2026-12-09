import type { AccountUser } from '../types';
import { describeAccount, getAccountButtonLabel, parseSession } from './user';

const ADAM: AccountUser = {
  name: 'Adam Issoufi',
  email: 'adam@issoufi.fr',
  displayName: 'Adam',
  provider: 'google'
};

describe('parseSession', () => {
  it('reads the user and the service of the session', () => {
    expect(
      parseSession({
        user: { name: 'Adam Issoufi', email: 'adam@issoufi.fr', displayName: 'Adam', id: 'u' },
        session: { provider: 'google', token: 't' }
      })
    ).toEqual(ADAM);
  });

  it('keeps the settings of an account whose sync of the settings is on, as their text', () => {
    const body = { user: { name: 'Ada', email: 'ada@example.org' }, session: {} };

    expect(
      parseSession({ ...body, user: { ...body.user, settings: '{"effects":"soft"}' } })
    ).toMatchObject({ settings: '{"effects":"soft"}' });

    for (const settings of [null, undefined, 7, { effects: 'soft' }]) {
      expect(parseSession({ ...body, user: { ...body.user, settings } })).not.toHaveProperty(
        'settings'
      );
    }
  });

  it('falls back on the first word of the name without a first name', () => {
    expect(
      parseSession({ user: { name: ' Ada  Lovelace ', email: 'ada@example.org' }, session: {} })
    ).toEqual({
      name: 'Ada  Lovelace',
      email: 'ada@example.org',
      displayName: 'Ada',
      provider: null
    });
  });

  it('falls back on the e-mail address without a name', () => {
    expect(parseSession({ user: { name: '', email: 'ada@example.org' } })).toMatchObject({
      name: 'ada@example.org',
      displayName: 'ada@example.org'
    });
  });

  it.each(['facebook', '', 7, null])('reads no service from %j', provider => {
    expect(
      parseSession({ user: { name: 'Ada', email: 'ada@example.org' }, session: { provider } })
        ?.provider
    ).toBeNull();
  });

  it.each([
    null,
    undefined,
    'session',
    [],
    {},
    { user: null },
    { user: { name: 'Ada' } },
    { user: { name: 'Ada', email: '  ' } },
    { user: { name: 'Ada', email: 42 } }
  ])('reads no user from %j', body => {
    expect(parseSession(body)).toBeNull();
  });
});

describe('describeAccount', () => {
  it('gives the e-mail address and the service of the session', () => {
    expect(describeAccount(ADAM)).toBe('adam@issoufi.fr · connecté avec Google');
    expect(describeAccount({ ...ADAM, provider: 'github' })).toBe(
      'adam@issoufi.fr · connecté avec GitHub'
    );
  });

  it('gives the e-mail address alone when the session does not say its service', () => {
    expect(describeAccount({ ...ADAM, provider: null })).toBe('adam@issoufi.fr');
  });
});

describe('getAccountButtonLabel', () => {
  it.each([
    ['Adam Issoufi', "Compte d'Adam Issoufi"],
    ['Élise Martin', "Compte d'Élise Martin"],
    ['hugo', "Compte d'hugo"],
    ['Paul Martin', 'Compte de Paul Martin'],
    ['ada@example.org', "Compte d'ada@example.org"],
    ['42', 'Compte de 42']
  ])('names the button of %j %j', (name, label) => {
    expect(getAccountButtonLabel({ ...ADAM, name })).toBe(label);
  });
});
