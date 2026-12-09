import { useAppDispatch, useAppSelector } from '../../../../app/hooks';
import { LazyChunk } from '../../../../components/LazyChunk';
import { historyImportClosed, selectIsHistoryImportOpen } from '../../viewSlice';
import { LazyImportDialog } from '../ImportDialog';

/**
 * Renders the import of the history of the device while it is open, from its code loaded on
 * demand the first time. A dialog that fails to load, offline or after a deploy, closes without
 * a word: the import was not asked for, and the next start of the sync offers it again. Must be
 * rendered inside a react-redux `<Provider>`.
 */
export function ImportDialogHost() {
  const dispatch = useAppDispatch();
  const isOpen = useAppSelector(selectIsHistoryImportOpen);

  if (!isOpen) {
    return null;
  }

  const closeImport = () => {
    dispatch(historyImportClosed());
  };

  return <LazyChunk chunk={LazyImportDialog} onError={closeImport} />;
}
