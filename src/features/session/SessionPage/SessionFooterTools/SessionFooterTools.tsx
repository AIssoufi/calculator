import { Icon } from '../../../../components/Icon';
import { USER_PLUS_ICON_SYMBOL } from '../../InviteButton/constants';
import { LEAVE_SESSION_LABEL, LOG_OUT_ICON_PATH } from '../constants';
import { INVITE_ANOTHER_LABEL, SHORT_LEAVE_LABEL } from './constants';
import './SessionFooterTools.css';

/** Props of {@link SessionFooterTools}. */
interface SessionFooterToolsProps {
  /** Opens Inviter. */
  onInvite?: () => void;
  /** Leaves the session for the solo calculator. */
  onLeave?: () => void;
}

/**
 * Renders the buttons of a shared session under the keys of a phone in portrait, where the header
 * has no room for them (CollabMobile mockup): « Quitter », named « Quitter la session », and
 * « Inviter quelqu'un d'autre », in cyan. The page shows them there only, through the footer.
 */
export function SessionFooterTools({ onInvite, onLeave }: SessionFooterToolsProps) {
  return (
    <>
      <button
        type="button"
        className="session-footer-tools__button"
        aria-label={LEAVE_SESSION_LABEL}
        onClick={() => onLeave?.()}
      >
        <Icon path={LOG_OUT_ICON_PATH} />
        {SHORT_LEAVE_LABEL}
      </button>
      <button
        type="button"
        className="session-footer-tools__button session-footer-tools__button--invite"
        aria-haspopup="dialog"
        onClick={() => onInvite?.()}
      >
        <Icon symbol={USER_PLUS_ICON_SYMBOL} />
        {INVITE_ANOTHER_LABEL}
      </button>
    </>
  );
}
