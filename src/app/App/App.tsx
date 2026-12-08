import { useState } from 'react';

import { isSessionPath, SessionRoute } from '../../features/session/SessionRoute';
import { CalculatorPage } from './CalculatorPage';

/**
 * Renders the app: the page of a shared session at an invitation link, `/s/<id>`, read once on
 * opening, whose code loads on demand; the page of the calculator anywhere else. Must be rendered
 * inside a react-redux `<Provider>`.
 */
const App = () => {
  const [isSession] = useState(() => isSessionPath(window.location.pathname));

  return isSession ? <SessionRoute /> : <CalculatorPage />;
};

export default App;
