import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { LazyChunk } from '../../../components/LazyChunk';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { chooseTexts, getTexts } from '../../language/language';
import { selectAccountStatus, signInOpened } from '../accountSlice';
import { reportAccountUnavailable } from '../actions';
import { LazyAccountMenuButton } from '../AccountMenuButton';
import { COMPACT_LAYOUT_QUERY } from '../constants';
import { ACCOUNT_TEXTS } from '../texts';
import { canSignIn } from '../utils/storage';
import { ACCOUNT_NOTE_TEXTS } from './texts';
import './AccountNote.css';

/** Props of {@link AccountNote}. */
interface AccountNoteProps {
  /** The reminder of the history, « Les calculs restent sur cet appareil. ». @default '' */
  text?: string;
  /** The classes of the note, those of the footer of the history. @default '' */
  className?: string;
}

/** The avatar of the history sheet, whose menu opens above it. */
function SheetAccountMenuButton() {
  return <LazyAccountMenuButton placement="above" />;
}

/**
 * Renders the note at the bottom of the history about where the calculations stay: for a visitor,
 * « Les calculs restent sur cet appareil. Se connecter pour les retrouver partout. », whose « Se
 * connecter » opens the sign-in dialog (Main and MobileHistory mockups), or, in a browser that
 * refuses the local storage, where a sign-in cannot succeed, « Synchronisation impossible dans ce
 * navigateur. Les calculs restent sur cet appareil. », without the link (#323); once signed in, the
 * reminder alone, beside the avatar and its menu on a phone, upright or in landscape, whose header
 * leaves them out. Without a text, a user signed in gets the avatar alone on a phone, and nothing
 * elsewhere. Must be rendered inside a react-redux `<Provider>`.
 */
export function AccountNote({ text = '', className = '' }: AccountNoteProps) {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectAccountStatus);
  const isCompact = useMediaQuery(COMPACT_LAYOUT_QUERY);
  const { noSync, signInEnd } = chooseTexts(ACCOUNT_NOTE_TEXTS);

  const openSignIn = () => {
    dispatch(signInOpened());
  };

  const reportFailure = () => {
    dispatch(reportAccountUnavailable());
  };

  const isVisitorWithoutSignIn = status === 'signedOut' && !canSignIn();

  if (isVisitorWithoutSignIn) {
    return (
      <p className={className}>
        {noSync} {text}
      </p>
    );
  }

  if (status === 'signedOut') {
    return (
      <p className={className}>
        {text}{' '}
        <button type="button" className="account-note__link" onClick={openSignIn}>
          {getTexts(ACCOUNT_TEXTS).signIn}
        </button>
        {signInEnd}
      </p>
    );
  }

  const showsAvatar = status === 'signedIn' && isCompact;

  if (!showsAvatar) {
    const hasText = text !== '';

    return hasText ? <p className={className}>{text}</p> : null;
  }

  return (
    <div className={`${className} account-note`}>
      <p className="account-note__text">{text}</p>
      <LazyChunk chunk={SheetAccountMenuButton} onError={reportFailure} />
    </div>
  );
}
