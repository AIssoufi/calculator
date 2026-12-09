import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';

import toastReducer from '../toast/toastSlice';
import { reloadPage } from '../history/actions';
import {
  accountDeletionRequested,
  displayNameSubmitted,
  reportAccountUnavailable,
  signOutRequested
} from './actions';
import accountReducer, {
  sessionCheckStarted,
  sessionChecked,
  signInClosed,
  signInOpened,
  signInRequested
} from './accountSlice';
import { SIGNED_IN_FLAG_KEY } from './constants';
import { addAccountListeners, type AccountApi, type AccountListenerState } from './listeners';
import type { AccountUser } from './types';

const SITE = 'https://calculator.issoufi.fr';
const GITHUB_ADDRESS = 'https://github.com/login/oauth/authorize?state=y';
const ADA: AccountUser = {
  name: 'Ada Lovelace',
  email: 'ada@example.org',
  displayName: 'Ada',
  provider: 'github'
};

/** Parameters of {@link createTestStore}. */
interface CreateTestStoreParams {
  /** The calls of the client of the Worker that the test sets. */
  api?: Partial<AccountApi>;
  /** The path of the page. @default '/' */
  pathname?: string;
  /** The flag of a sign-in, set or not. @default false */
  isFlagSet?: boolean;
}

/** A call of the client of the Worker that fails, as offline. */
const failing = () => Promise.reject(new Error('Failed to fetch'));

/** A store with the account and the toast, its listeners on a fake page, storage and Worker. */
const createTestStore = ({
  api = {},
  pathname = '/',
  isFlagSet = false
}: CreateTestStoreParams) => {
  const storage = new Map<string, string>(isFlagSet ? [[SIGNED_IN_FLAG_KEY, '1']] : []);
  const page = { href: `${SITE}${pathname}`, pathname, assign: vi.fn() };
  const loadApi = vi.fn(async () => api as AccountApi);
  const listenerMiddleware = createListenerMiddleware<AccountListenerState>();

  addAccountListeners({
    startListening: listenerMiddleware.startListening,
    storage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => void storage.set(key, value),
      removeItem: key => void storage.delete(key)
    },
    loadApi,
    page
  });

  const store = configureStore({
    reducer: { account: accountReducer, toast: toastReducer },
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware().prepend(listenerMiddleware.middleware)
  });

  return { store, storage, page, loadApi };
};

/** Lets the effects of the listeners run. */
const settle = () => new Promise(resolve => setTimeout(resolve, 0));

describe('the check of the session', () => {
  it('signs the user in when the Worker knows the session', async () => {
    const { store, storage } = createTestStore({
      api: { requestSession: async () => ADA },
      isFlagSet: true
    });

    store.dispatch(sessionCheckStarted());
    await settle();

    expect(store.getState().account).toMatchObject({ status: 'signedIn', user: ADA });
    expect(storage.get(SIGNED_IN_FLAG_KEY)).toBe('1');
  });

  it('takes the flag away when the session ended', async () => {
    const { store, storage } = createTestStore({
      api: { requestSession: async () => null },
      isFlagSet: true
    });

    store.dispatch(sessionCheckStarted());
    await settle();

    expect(store.getState().account.status).toBe('signedOut');
    expect(storage.has(SIGNED_IN_FLAG_KEY)).toBe(false);
  });

  it('keeps the flag when the Worker cannot be asked, to ask again on the next visit', async () => {
    const { store, storage } = createTestStore({
      api: { requestSession: failing },
      isFlagSet: true
    });

    store.dispatch(sessionCheckStarted());
    await settle();

    expect(store.getState().account.status).toBe('signedOut');
    expect(storage.get(SIGNED_IN_FLAG_KEY)).toBe('1');
  });

  it('stays signed out when its code cannot load, offline after a deployment', async () => {
    const { store, loadApi } = createTestStore({ isFlagSet: true });
    loadApi.mockRejectedValueOnce(new Error('Failed to fetch dynamically imported module'));

    store.dispatch(sessionCheckStarted());
    await settle();

    expect(store.getState().account.status).toBe('signedOut');
  });
});

describe('the sign-in', () => {
  it('sets the flag and opens the page of the service', async () => {
    const requestSignIn = vi.fn(async () => GITHUB_ADDRESS);
    const { store, storage, page } = createTestStore({
      api: { requestSignIn },
      pathname: '/compte'
    });

    store.dispatch(signInRequested('github'));
    await settle();

    expect(requestSignIn).toHaveBeenCalledWith({
      provider: 'github',
      href: `${SITE}/compte`,
      returnsToAccount: false
    });
    expect(storage.get(SIGNED_IN_FLAG_KEY)).toBe('1');
    expect(page.assign).toHaveBeenCalledWith(GITHUB_ADDRESS);
  });

  it('asks to lead to « Mon compte » from the dialog of a visitor who opened it (#260)', async () => {
    const requestSignIn = vi.fn(async () => GITHUB_ADDRESS);
    const { store, page } = createTestStore({ api: { requestSignIn } });

    store.dispatch(signInOpened({ returnsToAccount: true }));
    store.dispatch(signInRequested('google'));
    await settle();

    expect(requestSignIn).toHaveBeenCalledWith({
      provider: 'google',
      href: `${SITE}/`,
      returnsToAccount: true
    });
    expect(page.assign).toHaveBeenCalledWith(GITHUB_ADDRESS);
  });

  it('leads back to the screen of origin once that dialog closed and opened again', async () => {
    const requestSignIn = vi.fn(async () => GITHUB_ADDRESS);
    const { store } = createTestStore({ api: { requestSignIn } });

    store.dispatch(signInOpened({ returnsToAccount: true }));
    store.dispatch(signInClosed());
    store.dispatch(signInOpened());
    store.dispatch(signInRequested('github'));
    await settle();

    expect(requestSignIn).toHaveBeenCalledWith(
      expect.objectContaining({ returnsToAccount: false })
    );
  });

  it('shows the refusal banner, without the flag, when the Worker cannot start it', async () => {
    const { store, storage, page } = createTestStore({ api: { requestSignIn: failing } });

    store.dispatch(signInRequested('google'));
    await settle();

    expect(store.getState().account.signIn).toEqual({
      isOpen: true,
      failedProvider: 'google',
      pendingProvider: null,
      returnsToAccount: false
    });
    expect(storage.has(SIGNED_IN_FLAG_KEY)).toBe(false);
    expect(page.assign).not.toHaveBeenCalled();
  });
});

describe('the sign-out', () => {
  it('takes the flag away and signs the user out, staying on the calculator', async () => {
    const { store, storage, page } = createTestStore({
      api: { requestSession: async () => ADA, requestSignOut: async () => undefined },
      isFlagSet: true
    });
    store.dispatch(sessionChecked(ADA));

    store.dispatch(signOutRequested());
    await settle();

    expect(store.getState().account).toMatchObject({ status: 'signedOut', user: null });
    expect(storage.has(SIGNED_IN_FLAG_KEY)).toBe(false);
    expect(page.assign).not.toHaveBeenCalled();
  });

  it('leaves « Mon compte » for the calculator', async () => {
    const { store, page } = createTestStore({
      api: { requestSignOut: async () => undefined },
      pathname: '/compte'
    });

    store.dispatch(signOutRequested());
    await settle();

    expect(page.assign).toHaveBeenCalledWith('/');
  });

  it('says so and stays signed in when the Worker refuses', async () => {
    const { store, storage } = createTestStore({
      api: { requestSignOut: failing },
      isFlagSet: true
    });
    store.dispatch(sessionChecked(ADA));

    store.dispatch(signOutRequested());
    await settle();

    expect(store.getState().account.status).toBe('signedIn');
    expect(store.getState().toast.shown).toMatchObject({
      message: 'Déconnexion impossible',
      tone: 'error'
    });
    expect(storage.get(SIGNED_IN_FLAG_KEY)).toBe('1');
  });
});

describe('the deletion', () => {
  it('takes the flag away and leaves for the calculator', async () => {
    const { store, storage, page } = createTestStore({
      api: { requestAccountDeletion: async () => undefined },
      pathname: '/compte',
      isFlagSet: true
    });
    store.dispatch(sessionChecked(ADA));

    store.dispatch(accountDeletionRequested());
    await settle();

    expect(store.getState().account.status).toBe('signedOut');
    expect(storage.has(SIGNED_IN_FLAG_KEY)).toBe(false);
    expect(page.assign).toHaveBeenCalledWith('/');
  });

  it('says so and keeps the account when the Worker refuses', async () => {
    const { store, page } = createTestStore({
      api: { requestAccountDeletion: failing },
      pathname: '/compte'
    });
    store.dispatch(sessionChecked(ADA));

    store.dispatch(accountDeletionRequested());
    await settle();

    expect(store.getState().account.user).toEqual(ADA);
    expect(store.getState().account.isDeletionPending).toBe(false);
    expect(store.getState().toast.shown?.message).toBe('Suppression impossible');
    expect(page.assign).not.toHaveBeenCalled();
  });
});

describe('the first name of the sessions', () => {
  it('keeps the new first name once the Worker kept it', async () => {
    const requestDisplayNameChange = vi.fn(async () => undefined);
    const { store } = createTestStore({ api: { requestDisplayNameChange } });
    store.dispatch(sessionChecked(ADA));

    store.dispatch(displayNameSubmitted('Grace'));
    await settle();

    expect(requestDisplayNameChange).toHaveBeenCalledWith({ displayName: 'Grace' });
    expect(store.getState().account.user?.displayName).toBe('Grace');
    expect(store.getState().toast.shown).toMatchObject({
      message: 'Prénom enregistré',
      tone: 'success'
    });
  });

  it('says so and keeps the former first name when the Worker refuses', async () => {
    const { store } = createTestStore({ api: { requestDisplayNameChange: failing } });
    store.dispatch(sessionChecked(ADA));

    store.dispatch(displayNameSubmitted('Grace'));
    await settle();

    expect(store.getState().account.user?.displayName).toBe('Ada');
    expect(store.getState().toast.shown?.message).toBe('Prénom non enregistré');
  });
});

describe('a part of the account that fails to load', () => {
  it('closes the sign-in dialog and offers to reload the page', () => {
    const { store } = createTestStore({});
    store.dispatch(signInOpened());

    store.dispatch(reportAccountUnavailable());

    expect(store.getState().account.signIn.isOpen).toBe(false);
    expect(store.getState().toast.shown).toMatchObject({
      message: 'Compte indisponible',
      tone: 'error',
      action: { label: 'Recharger', dispatched: reloadPage() }
    });
  });
});

describe('a visitor who never signed in', () => {
  it('loads nothing of the client of the Worker until an account is used', () => {
    const { loadApi } = createTestStore({});

    expect(loadApi).not.toHaveBeenCalled();
  });
});
