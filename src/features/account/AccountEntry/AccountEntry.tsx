import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { LazyChunk } from '../../../components/LazyChunk';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { selectAccountStatus } from '../accountSlice';
import { reportAccountUnavailable } from '../actions';
import { LazyAccountMenuButton } from '../AccountMenuButton';
import { COMPACT_LAYOUT_QUERY } from '../constants';
import { SignInButton } from '../SignInButton';
import { canSignIn } from '../utils/storage';
import { AccountSkeleton } from './AccountSkeleton';

/** The avatar of the header, whose menu opens under it. */
function HeaderAccountMenuButton() {
  return <LazyAccountMenuButton placement="below" />;
}

/** The part of the account that a place of the header shows. */
export type AccountEntryPart = 'signIn' | 'avatar';

/** Props of {@link AccountEntry}. */
export interface AccountEntryProps {
  /**
   * The part this place shows: « Se connecter », first of the tools for a visitor (Main mockup), or
   * the avatar, last of them once signed in (MainSignedIn mockup). Both when missing.
   */
  part?: AccountEntryPart;
}

/**
 * Renders the account in the header: « Se connecter » for a visitor, except in a browser that
 * refuses the local storage, where a sign-in cannot succeed (#323), the avatar and its menu once
 * the Worker said the user signed in, loaded on demand, and a skeleton of the avatar while the app
 * asks (Loading mockup). The header renders it twice, once per part, since the mockups place them
 * at both ends of the tools. A phone, upright or in landscape, shows neither in its header: the
 * history sheet holds them (M12). An avatar that fails to load says so with the toast « Compte
 * indisponible · Recharger ». Must be rendered inside a react-redux `<Provider>`.
 */
export function AccountEntry({ part }: AccountEntryProps) {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectAccountStatus);
  const isCompact = useMediaQuery(COMPACT_LAYOUT_QUERY);
  const showsSignIn = part !== 'avatar';
  const showsAvatar = part !== 'signIn';

  if (isCompact) {
    return null;
  }

  if (status === 'signedOut') {
    const offersSignIn = showsSignIn && canSignIn();

    return offersSignIn ? <SignInButton /> : null;
  }

  if (!showsAvatar) {
    return null;
  }

  if (status === 'checking') {
    return <AccountSkeleton />;
  }

  const reportFailure = () => {
    dispatch(reportAccountUnavailable());
  };

  return <LazyChunk chunk={HeaderAccountMenuButton} onError={reportFailure} />;
}
