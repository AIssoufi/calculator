import { accountDeletionRequested } from './actions';
import reducer, {
  accountDeleted,
  accountDeletionFailed,
  createAccountState,
  accountSettingsChanged,
  displayNameChanged,
  selectAccountStatus,
  selectAccountUser,
  selectIsDeletionPending,
  selectSignIn,
  sessionCheckFailed,
  sessionCheckStarted,
  sessionChecked,
  signInClosed,
  signInFailed,
  signInOpened,
  signInRequested,
  signedOut
} from './accountSlice';
import type { AccountUser } from './types';

const ADA: AccountUser = {
  name: 'Ada Lovelace',
  email: 'ada@example.org',
  displayName: 'Ada',
  provider: 'github'
};

/** The state of a signed-in user. */
const signedIn = () => reducer(createAccountState(), sessionChecked(ADA));

describe('accountSlice', () => {
  it('starts signed out, everything closed', () => {
    expect(reducer(undefined, { type: 'init' })).toEqual({
      status: 'signedOut',
      user: null,
      signIn: {
        isOpen: false,
        failedProvider: null,
        pendingProvider: null,
        returnsToAccount: false
      },
      isDeletionPending: false
    });
  });

  it('checks the session, then signs the user in', () => {
    const checking = reducer(undefined, sessionCheckStarted());
    const signedIn = reducer(checking, sessionChecked(ADA));

    expect(checking.status).toBe('checking');
    expect(signedIn).toMatchObject({ status: 'signedIn', user: ADA });
  });

  it('stays signed out when the session ended or the check failed', () => {
    const checking = reducer(undefined, sessionCheckStarted());

    expect(reducer(checking, sessionChecked(null))).toMatchObject({
      status: 'signedOut',
      user: null
    });
    expect(reducer(checking, sessionCheckFailed()).status).toBe('signedOut');
  });

  it('opens the sign-in dialog, with or without the banner of a refusal', () => {
    expect(reducer(undefined, signInOpened()).signIn).toEqual({
      isOpen: true,
      failedProvider: null,
      pendingProvider: null,
      returnsToAccount: false
    });
    expect(reducer(undefined, signInOpened({ failedProvider: 'github' })).signIn).toEqual({
      isOpen: true,
      failedProvider: 'github',
      pendingProvider: null,
      returnsToAccount: false
    });
  });

  it.each([
    ['nothing', undefined],
    ['an empty payload', {}],
    ['fields left undefined', { failedProvider: undefined, returnsToAccount: undefined }]
  ])('opens the sign-in dialog without a banner nor « Mon compte » from %s', (_case, payload) => {
    expect(reducer(undefined, signInOpened(payload)).signIn).toEqual({
      isOpen: true,
      failedProvider: null,
      pendingProvider: null,
      returnsToAccount: false
    });
  });

  it('opens the sign-in dialog of a visitor who opened « Mon compte », which leads there (#260)', () => {
    expect(reducer(undefined, signInOpened({ returnsToAccount: true })).signIn).toEqual({
      isOpen: true,
      failedProvider: null,
      pendingProvider: null,
      returnsToAccount: true
    });
    expect(
      reducer(undefined, signInOpened({ failedProvider: 'google', returnsToAccount: true })).signIn
    ).toEqual({
      isOpen: true,
      failedProvider: 'google',
      pendingProvider: null,
      returnsToAccount: true
    });
  });

  it('forgets « Mon compte » when the dialog opens again from another screen', () => {
    const fromAccount = reducer(undefined, signInOpened({ returnsToAccount: true }));

    expect(reducer(fromAccount, signInOpened()).signIn.returnsToAccount).toBe(false);
  });

  it('keeps leading to « Mon compte » through a press and a refusal (#260)', () => {
    const fromAccount = reducer(undefined, signInOpened({ returnsToAccount: true }));
    const pending = reducer(fromAccount, signInRequested('github'));
    const failed = reducer(pending, signInFailed('github'));

    expect(pending.signIn.returnsToAccount).toBe(true);
    expect(failed.signIn).toEqual({
      isOpen: true,
      failedProvider: 'github',
      pendingProvider: null,
      returnsToAccount: true
    });
  });

  it('forgets « Mon compte » once the dialog closes without a sign-in (#260)', () => {
    const fromAccount = reducer(undefined, signInOpened({ returnsToAccount: true }));
    const closed = reducer(fromAccount, signInClosed());

    expect(closed.signIn.returnsToAccount).toBe(false);
    expect(reducer(closed, signInOpened()).signIn.returnsToAccount).toBe(false);
  });

  it('waits on the service pressed, drops an earlier banner, then shows a refusal', () => {
    const refused = reducer(undefined, signInOpened({ failedProvider: 'github' }));
    const pending = reducer(refused, signInRequested('google'));
    const failed = reducer(pending, signInFailed('google'));

    expect(pending.signIn).toEqual({
      isOpen: true,
      failedProvider: null,
      pendingProvider: 'google',
      returnsToAccount: false
    });
    expect(failed.signIn).toEqual({
      isOpen: true,
      failedProvider: 'google',
      pendingProvider: null,
      returnsToAccount: false
    });
  });

  it('closes the sign-in dialog and forgets its banner', () => {
    const closed = reducer(reducer(undefined, signInFailed('github')), signInClosed());

    expect(closed.signIn).toEqual({
      isOpen: false,
      failedProvider: null,
      pendingProvider: null,
      returnsToAccount: false
    });
  });

  it.each([
    ['a sign-out', signedOut()],
    ['a deletion', accountDeleted()]
  ])('leaves the account after %s', (_name, action) => {
    expect(reducer(signedIn(), action)).toMatchObject({ status: 'signedOut', user: null });
  });

  it('waits for the deletion until the Worker deleted the account or refused', () => {
    const pending = reducer(signedIn(), accountDeletionRequested());

    expect(selectIsDeletionPending({ account: pending })).toBe(true);
    expect(reducer(pending, accountDeletionFailed())).toMatchObject({
      isDeletionPending: false,
      status: 'signedIn'
    });
    expect(reducer(pending, accountDeleted())).toMatchObject({
      isDeletionPending: false,
      status: 'signedOut'
    });
  });

  it('changes the first name of the user, and nothing while signed out', () => {
    expect(reducer(signedIn(), displayNameChanged('Grace')).user?.displayName).toBe('Grace');
    expect(reducer(undefined, displayNameChanged('Grace')).user).toBeNull();
  });

  it('keeps the settings of the user once their sync turns on, and drops them once off', () => {
    const synced = reducer(signedIn(), accountSettingsChanged('{"effects":"soft"}'));

    expect(synced.user?.settings).toBe('{"effects":"soft"}');
    expect(reducer(synced, accountSettingsChanged(null)).user?.settings).toBeUndefined();
    expect(reducer(synced, accountSettingsChanged(null)).user?.displayName).toBe(
      synced.user?.displayName
    );
    expect(reducer(undefined, accountSettingsChanged('{"effects":"off"}')).user).toBeNull();
  });

  it('gives back the same state when an action changes nothing, so that no selector sees one', () => {
    const visitor = reducer(undefined, { type: 'init' });
    const pending = reducer(signedIn(), accountDeletionRequested());

    expect(reducer(visitor, signInClosed())).toBe(visitor);
    expect(reducer(visitor, signedOut())).toBe(visitor);
    expect(reducer(visitor, sessionCheckFailed())).toBe(visitor);
    expect(reducer(visitor, displayNameChanged('Grace'))).toBe(visitor);
    expect(reducer(visitor, accountSettingsChanged(null))).toBe(visitor);
    expect(reducer(pending, accountDeletionRequested())).toBe(pending);
  });

  it('leaves the state it receives as it was', () => {
    const account = signedIn();
    const before = structuredClone(account);

    reducer(account, displayNameChanged('Grace'));
    reducer(account, signInRequested('google'));
    reducer(account, signInFailed('github'));
    reducer(account, accountDeleted());

    expect(account).toEqual(before);
  });

  it('selects its parts', () => {
    const account = signedIn();

    expect(selectAccountStatus({ account })).toBe('signedIn');
    expect(selectAccountUser({ account })).toEqual(ADA);
    expect(selectSignIn({ account }).isOpen).toBe(false);
  });
});
