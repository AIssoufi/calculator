import type { UnknownAction } from '@reduxjs/toolkit';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { Provider } from 'react-redux';

import { setupStore } from '../../../../app/store';
import { createMemoryStorage } from '../../../history/testUtils';
import { sessionCheckStarted, sessionChecked, signedOut, signInClosed } from '../../accountSlice';
import { createTestPage } from '../../../../app/testUtils';
import { refuseLocalStorage, TEST_USER } from '../../testUtils';
import { useAccountRoute, type RoutePage } from './useAccountRoute';

/**
 * Renders the hook at a path, with a store of its own, after the actions that the start of the
 * account dispatched before the first render, if any.
 */
const renderRoute = (pathname: string, ...startActions: UnknownAction[]) => {
  const store = setupStore({ storage: createMemoryStorage(), page: createTestPage(pathname) });

  for (const action of startActions) {
    store.dispatch(action);
  }

  const page: RoutePage = { pathname, replaceAddress: vi.fn() };
  const wrapper = ({ children }: { children: ReactNode }) => (
    <Provider store={store}>{children}</Provider>
  );
  const rendered = renderHook(() => useAccountRoute(page), { wrapper });

  return { ...rendered, store, page };
};

describe('useAccountRoute', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the calculator at any other path', () => {
    const { result, store } = renderRoute('/');

    act(() => {
      store.dispatch(sessionChecked(TEST_USER));
    });

    expect(result.current).toBe(false);
  });

  it('shows « Mon compte » at /compte while the app asks, then once signed in', () => {
    const { result, store, page } = renderRoute('/compte', sessionCheckStarted());

    expect(result.current).toBe(true);

    act(() => {
      store.dispatch(sessionChecked(TEST_USER));
    });
    expect(result.current).toBe(true);
    expect(page.replaceAddress).not.toHaveBeenCalled();
  });

  it('sends a visitor home with the sign-in dialog open, which leads to « Mon compte » (#260)', () => {
    const { result, store, page } = renderRoute('/compte');

    expect(result.current).toBe(false);
    expect(page.replaceAddress).toHaveBeenCalledWith('/');
    expect(store.getState().account.signIn).toMatchObject({
      isOpen: true,
      failedProvider: null,
      returnsToAccount: true
    });
  });

  it('leaves a visitor on the calculator once the dialog closes without a sign-in (#260)', () => {
    const { result, store, page } = renderRoute('/compte');

    act(() => {
      store.dispatch(signInClosed());
    });

    expect(result.current).toBe(false);
    expect(page.replaceAddress).toHaveBeenCalledTimes(1);
    expect(store.getState().account.signIn).toMatchObject({
      isOpen: false,
      returnsToAccount: false
    });
  });

  it('opens no dialog that leads to « Mon compte » anywhere else', () => {
    const { store, page } = renderRoute('/');

    expect(page.replaceAddress).not.toHaveBeenCalled();
    expect(store.getState().account.signIn.isOpen).toBe(false);
  });

  it('sends a visitor home without the sign-in dialog where a sign-in cannot succeed (#323)', () => {
    refuseLocalStorage();
    const { result, store, page } = renderRoute('/compte');

    expect(result.current).toBe(false);
    expect(page.replaceAddress).toHaveBeenCalledWith('/');
    expect(store.getState().account.signIn.isOpen).toBe(false);
  });

  it('sends home a user whose session ended, the next sign-in leading to « Mon compte »', () => {
    const { result, store, page } = renderRoute('/compte', sessionCheckStarted());

    act(() => {
      store.dispatch(sessionChecked(null));
    });

    expect(result.current).toBe(false);
    expect(page.replaceAddress).toHaveBeenCalledWith('/');
    expect(store.getState().account.signIn).toMatchObject({
      isOpen: true,
      returnsToAccount: true
    });
  });

  it('keeps the page of a user who signs out on it, while it leaves for the calculator', () => {
    const { result, store, page } = renderRoute('/compte', sessionChecked(TEST_USER));

    act(() => {
      store.dispatch(signedOut());
    });

    expect(result.current).toBe(true);
    expect(page.replaceAddress).not.toHaveBeenCalled();
    expect(store.getState().account.signIn.isOpen).toBe(false);
  });
});
