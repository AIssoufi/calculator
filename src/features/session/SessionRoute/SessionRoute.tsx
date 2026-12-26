import { useState } from 'react';

import { CalculatorPage } from '../../../app/App/CalculatorPage';
import { useAppDispatch } from '../../../app/hooks';
import { LazyChunk } from '../../../components/LazyChunk';
import { getTexts } from '../../language/language';
import { showUnavailableToast } from '../../toast/actions';
import { LazySessionPage } from '../SessionPage';
import { SESSION_TEXTS } from '../texts';

/**
 * Renders the page of a shared session at an invitation link, from its code loaded on demand. When
 * that code fails to load, offline or after a deploy, the calculator shows alone, and the toast
 * « Session indisponible · Recharger » says so: the browser keeps the failure of a module until the
 * page reloads. Must be rendered inside a react-redux `<Provider>`.
 */
export function SessionRoute() {
  const dispatch = useAppDispatch();
  const [hasFailed, setHasFailed] = useState(false);

  if (hasFailed) {
    return <CalculatorPage />;
  }

  const reportFailure = () => {
    setHasFailed(true);
    dispatch(showUnavailableToast(getTexts(SESSION_TEXTS).unavailableToast));
  };

  return <LazyChunk chunk={LazySessionPage} onError={reportFailure} />;
}
