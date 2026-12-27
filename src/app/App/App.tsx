import { useState } from 'react';

import { AccountPageHost } from '../../features/account/AccountPageHost';
import { useAccountRoute } from '../../features/account/hooks/useAccountRoute';
import { selectLanguage } from '../../features/language/languageSlice';
import { isSessionPath, SessionRoute } from '../../features/session/SessionRoute';
import { SoloRoute } from '../../features/session/SoloRoute';
import { useAppSelector } from '../hooks';
import { useRepeatPressGuard } from './hooks/useRepeatPressGuard';

/**
 * Renders the app: the page of a shared session at an invitation link, `/s/<id>`, read once on
 * opening, whose code loads on demand; « Mon compte » at `/compte`, while the user is signed in;
 * the page of the calculator anywhere else, from which « Calculer à plusieurs » opens a new
 * session. On every page, the second press of a double press that closes or opens a screen is
 * ignored. A change of language draws every screen again, which keeps its state and its focus. Must
 * be rendered inside a react-redux `<Provider>`.
 */
const App = () => {
  const [isSession] = useState(() => isSessionPath(window.location.pathname));
  const showsAccountPage = useAccountRoute();
  useRepeatPressGuard();
  // The texts are read as each component renders, and this render reaches them all.
  useAppSelector(selectLanguage);

  if (isSession) {
    return <SessionRoute />;
  }

  if (showsAccountPage) {
    return <AccountPageHost />;
  }

  return <SoloRoute />;
};

export default App;
