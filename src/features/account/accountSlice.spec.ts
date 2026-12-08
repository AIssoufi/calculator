import reducer, {
  accountDeleted,
  accountMenuClosed,
  accountMenuToggled,
  createAccountState,
  displayNameChanged,
  selectAccountStatus,
  selectAccountUser,
  selectIsAccountMenuOpen,
  selectSignIn,
  sessionCheckFailed,
  sessionCheckStarted,
  sessionChecked,
  signInClosed,
  signInFailed,
  signInOpened,
  signInRequested,
  signOutRequested,
  signedOut
} from './accountSlice';
import type { AccountUser } from './types';

const ADA: AccountUser = {
  name: 'Ada Lovelace',
  email: 'ada@example.org',
  displayName: 'Ada',
  provider: 'github'
};

/** The state of a signed-in user whose menu is open. */
const signedInWithMenu = () =>
  reducer(reducer(createAccountState(), sessionChecked(ADA)), accountMenuToggled());

describe('accountSlice', () => {
  it('starts signed out, everything closed', () => {
    expect(reducer(undefined, { type: 'init' })).toEqual({
      status: 'signedOut',
      user: null,
      signIn: { isOpen: false, failedProvider: null, pendingProvider: null },
      isMenuOpen: false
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
      pendingProvider: null
    });
    expect(reducer(undefined, signInOpened({ failedProvider: 'github' })).signIn).toEqual({
      isOpen: true,
      failedProvider: 'github',
      pendingProvider: null
    });
  });

  it('waits on the service pressed, drops an earlier banner, then shows a refusal', () => {
    const refused = reducer(undefined, signInOpened({ failedProvider: 'github' }));
    const pending = reducer(refused, signInRequested('google'));
    const failed = reducer(pending, signInFailed('google'));

    expect(pending.signIn).toEqual({
      isOpen: true,
      failedProvider: null,
      pendingProvider: 'google'
    });
    expect(failed.signIn).toEqual({
      isOpen: true,
      failedProvider: 'google',
      pendingProvider: null
    });
  });

  it('closes the sign-in dialog and forgets its banner', () => {
    const closed = reducer(reducer(undefined, signInFailed('github')), signInClosed());

    expect(closed.signIn).toEqual({ isOpen: false, failedProvider: null, pendingProvider: null });
  });

  it('opens and closes the account menu', () => {
    const open = signedInWithMenu();

    expect(open.isMenuOpen).toBe(true);
    expect(reducer(open, accountMenuToggled()).isMenuOpen).toBe(false);
    expect(reducer(open, accountMenuClosed()).isMenuOpen).toBe(false);
    expect(reducer(open, signOutRequested())).toMatchObject({
      isMenuOpen: false,
      status: 'signedIn'
    });
  });

  it.each([
    ['a sign-out', signedOut()],
    ['a deletion', accountDeleted()]
  ])('leaves the account after %s', (_name, action) => {
    expect(reducer(signedInWithMenu(), action)).toMatchObject({
      status: 'signedOut',
      user: null,
      isMenuOpen: false
    });
  });

  it('changes the first name of the user, and nothing while signed out', () => {
    const signedIn = reducer(undefined, sessionChecked(ADA));

    expect(reducer(signedIn, displayNameChanged('Grace')).user?.displayName).toBe('Grace');
    expect(reducer(undefined, displayNameChanged('Grace')).user).toBeNull();
  });

  it('selects its parts', () => {
    const account = signedInWithMenu();

    expect(selectAccountStatus({ account })).toBe('signedIn');
    expect(selectAccountUser({ account })).toEqual(ADA);
    expect(selectIsAccountMenuOpen({ account })).toBe(true);
    expect(selectSignIn({ account }).isOpen).toBe(false);
  });
});
