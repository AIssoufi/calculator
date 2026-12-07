import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { LazyChunk } from '../../../components/LazyChunk';
import { LazyShareDialog } from '../ShareDialog';
import { reportShareUnavailable, selectSharedEntryId } from '../shareSlice';

/**
 * Renders the Share dialog while a calculation of the history is shared, from its code loaded on
 * demand the first time. A dialog that fails to load, offline or after a deploy, closes, and the
 * toast « Partage indisponible · Recharger » says so: the browser keeps the failure of a module
 * until the page reloads (journal J83). Must be rendered inside a react-redux `<Provider>`.
 */
export function ShareDialogHost() {
  const dispatch = useAppDispatch();
  const sharedEntryId = useAppSelector(selectSharedEntryId);

  if (sharedEntryId === null) {
    return null;
  }

  const reportFailure = () => {
    dispatch(reportShareUnavailable());
  };

  return <LazyChunk chunk={LazyShareDialog} onError={reportFailure} />;
}
