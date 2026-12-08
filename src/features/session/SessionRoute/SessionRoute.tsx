import { useState } from 'react';

import { CalculatorPage } from '../../../app/App/CalculatorPage';
import { useAppDispatch } from '../../../app/hooks';
import { LazyChunk } from '../../../components/LazyChunk';
import { reloadPage } from '../../history/actions';
import { RELOAD_LABEL } from '../../history/constants';
import { showToast } from '../../toast/toastSlice';
import { LazySessionPage } from '../SessionPage';
import { SESSION_UNAVAILABLE_TOAST } from './constants';

/**
 * Renders the page of a shared session at an invitation link, from its code loaded on demand. When
 * that code fails to load, offline or after a deploy, the calculator shows alone, and the toast
 * « Session indisponible · Recharger » says so: the browser keeps the failure of a module until the
 * page reloads (journal J83). Must be rendered inside a react-redux `<Provider>`.
 */
export function SessionRoute() {
  const dispatch = useAppDispatch();
  const [hasFailed, setHasFailed] = useState(false);

  if (hasFailed) {
    return <CalculatorPage />;
  }

  const reportFailure = () => {
    setHasFailed(true);
    dispatch(
      showToast({
        message: SESSION_UNAVAILABLE_TOAST,
        tone: 'error',
        action: { label: RELOAD_LABEL, dispatched: reloadPage() }
      })
    );
  };

  return <LazyChunk chunk={LazySessionPage} onError={reportFailure} />;
}
