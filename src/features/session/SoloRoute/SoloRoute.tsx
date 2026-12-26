import { useState } from 'react';

import { CalculatorPage } from '../../../app/App/CalculatorPage';
import { useAppDispatch } from '../../../app/hooks';
import { getTexts } from '../../language/language';
import { showUnavailableToast } from '../../toast/actions';
import { InviteButton } from '../InviteButton';
import { loadSessionCode, type SessionCode } from '../SessionPage';
import { SESSION_TEXTS } from '../texts';

/**
 * Renders the solo calculator with « Calculer à plusieurs » in its header, which loads the code of
 * the sessions on demand and then shows the page of a session that this browser prepares, Inviter
 * open over the calculator. The calculator stays as it is while the code loads; a code that fails
 * to load leaves it alone, with the toast « Session indisponible · Recharger ». Must be rendered
 * inside a react-redux `<Provider>`.
 */
export function SoloRoute() {
  const dispatch = useAppDispatch();
  const [sessionCode, setSessionCode] = useState<SessionCode | null>(null);

  if (sessionCode) {
    const { SessionPage } = sessionCode;

    return <SessionPage startsHosting />;
  }

  const reportFailure = () => {
    dispatch(showUnavailableToast(getTexts(SESSION_TEXTS).unavailableToast));
  };

  const startSession = () => {
    loadSessionCode().then(setSessionCode, reportFailure);
  };

  return <CalculatorPage tools={<InviteButton onClick={startSession} />} />;
}
