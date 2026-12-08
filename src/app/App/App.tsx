import { useState } from 'react';

import { isSessionPath, SessionRoute } from '../../features/session/SessionRoute';
import { SoloRoute } from '../../features/session/SoloRoute';

/**
 * Renders the app: the page of a shared session at an invitation link, `/s/<id>`, read once on
 * opening, whose code loads on demand; the page of the calculator anywhere else, from which
 * « Calculer à plusieurs » opens a new session. Must be rendered inside a react-redux `<Provider>`.
 */
const App = () => {
  const [isSession] = useState(() => isSessionPath(window.location.pathname));

  return isSession ? <SessionRoute /> : <SoloRoute />;
};

export default App;
