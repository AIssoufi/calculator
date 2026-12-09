import { useEffect, useState } from 'react';

import { useAppDispatch, useAppSelector } from '../../../../app/hooks';
import { selectAccountStatus, signInOpened } from '../../accountSlice';
import { ACCOUNT_PATH, HOME_PATH } from '../../constants';
import { canSignIn } from '../../utils/storage';

/** The page the route reads its address from, and writes it to. */
export interface RoutePage {
  /** The path of the page, as `location.pathname`. */
  pathname: string;
  /** Puts an address in place of the current one, without a reload, as `history.replaceState`. */
  replaceAddress: (address: string) => void;
}

/**
 * What the page shows: « Mon compte », the calculator, or the calculator for a visitor who opened
 * `/compte`, sent home with the sign-in dialog.
 */
type AppRoute = 'account' | 'calculator' | 'visitorSentHome';

/** The page of the browser. */
const browserPage: RoutePage = {
  get pathname() {
    return window.location.pathname;
  },
  replaceAddress: address => {
    window.history.replaceState(window.history.state, '', address);
  }
};

/**
 * Tells whether the page shows « Mon compte » rather than the calculator: at `/compte`, which the
 * Worker answers with the page of the app (journal J12), while the user is signed in or the app
 * asks the Worker. A visitor who is not signed in finds the calculator in its place, at `/`, with
 * the sign-in dialog open, which leads to « Mon compte » once signed in, and leaves the visitor on
 * the calculator once closed (#260); in a browser that refuses the local storage, where a sign-in
 * cannot succeed, without the dialog (#323). A user who signs out or deletes the account on the
 * page stays on it, empty, while the page leaves for the calculator. Must be called inside a
 * react-redux `<Provider>`, once for the page.
 *
 * @param page - The page of the browser, which the tests replace.
 * @returns Whether to render « Mon compte ».
 */
export const useAccountRoute = (page: RoutePage = browserPage) => {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectAccountStatus);
  const [route, setRoute] = useState<AppRoute>(() =>
    page.pathname === ACCOUNT_PATH ? 'account' : 'calculator'
  );
  const [hasBeenSignedIn, setHasBeenSignedIn] = useState(false);

  // Decided while rendering, as React advises over an effect: a sign-out on the page is no visitor.
  if (status === 'signedIn' && !hasBeenSignedIn) {
    setHasBeenSignedIn(true);
  }

  const isVisitorOnAccountPage = route === 'account' && status === 'signedOut' && !hasBeenSignedIn;

  if (isVisitorOnAccountPage) {
    setRoute('visitorSentHome');
  }

  useEffect(() => {
    if (route !== 'visitorSentHome') {
      return;
    }

    page.replaceAddress(HOME_PATH);

    if (canSignIn()) {
      dispatch(signInOpened({ returnsToAccount: true }));
    }
  }, [dispatch, page, route]);

  return route === 'account' && !isVisitorOnAccountPage;
};
