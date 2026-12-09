import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { LazyChunk } from '../../../components/LazyChunk';
import { selectSignIn } from '../accountSlice';
import { reportAccountUnavailable } from '../actions';
import { LazySignInDialog } from '../SignInDialog';

/**
 * Renders the sign-in dialog while it is open, from its code loaded on demand the first time. A
 * dialog that fails to load, offline or after a deploy, closes, and the toast « Compte
 * indisponible · Recharger » says so: the browser keeps the failure of a module until the page
 * reloads (journal J83). Must be rendered inside a react-redux `<Provider>`.
 */
export function SignInDialogHost() {
  const dispatch = useAppDispatch();
  const { isOpen } = useAppSelector(selectSignIn);

  if (!isOpen) {
    return null;
  }

  const reportFailure = () => {
    dispatch(reportAccountUnavailable());
  };

  return <LazyChunk chunk={LazySignInDialog} onError={reportFailure} />;
}
