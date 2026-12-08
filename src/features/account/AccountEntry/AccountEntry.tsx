import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { LazyChunk } from '../../../components/LazyChunk';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { selectAccountStatus } from '../accountSlice';
import { reportAccountUnavailable } from '../actions';
import { LazyAccountMenuButton } from '../AccountMenuButton';
import { COMPACT_LAYOUT_QUERY } from '../constants';
import { SignInButton } from '../SignInButton';

/** The avatar of the header, whose menu opens under it. */
function HeaderAccountMenuButton() {
  return <LazyAccountMenuButton placement="below" />;
}

/**
 * Renders the account in the header, first of the tools: « Se connecter » for a visitor (Main
 * mockup), the avatar and its menu once the Worker said the user signed in (MainSignedIn mockup),
 * loaded on demand, and nothing while the app asks. A phone, upright or in landscape, shows neither
 * in its header: the history sheet holds them (M12). An avatar that fails to load says so with the
 * toast « Compte indisponible · Recharger ». Must be rendered inside a react-redux `<Provider>`.
 */
export function AccountEntry() {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectAccountStatus);
  const isCompact = useMediaQuery(COMPACT_LAYOUT_QUERY);

  if (isCompact) {
    return null;
  }

  if (status === 'signedOut') {
    return <SignInButton />;
  }

  if (status === 'checking') {
    return null;
  }

  const reportFailure = () => {
    dispatch(reportAccountUnavailable());
  };

  return <LazyChunk chunk={HeaderAccountMenuButton} onError={reportFailure} />;
}
