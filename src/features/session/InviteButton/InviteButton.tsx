import type { Ref } from 'react';

import { Icon } from '../../../components/Icon';
import { getTexts } from '../../language/language';
import { SESSION_TEXTS } from '../texts';
import { USER_PLUS_ICON_SYMBOL } from './constants';
import './InviteButton.css';

/** Props of {@link InviteButton}. */
interface InviteButtonProps {
  /**
   * Label of the button: « Calculer à plusieurs » on the solo calculator (Main mockup), « Inviter »
   * in a session (Collab mockup). @default 'Calculer à plusieurs', in the language of the app
   */
  label?: string;
  /** Class added to the button, such as the one that keeps it off the header of a phone. */
  className?: string;
  /**
   * Ref of the button, such as the one through which a session being created notes whether it held
   * the focus as « Inviter » takes its place.
   */
  ref?: Ref<HTMLButtonElement>;
  /** Opens Inviter. Without it, the button does nothing. */
  onClick?: () => void;
}

/**
 * Renders the button of the header that opens Inviter: a cyan chip with the icon « user-plus » and
 * its label, as the Main, Tablet and Collab mockups draw it, and the icon alone, named by its
 * label, on a phone and in landscape, as the Mobile and Landscape mockups do.
 */
export function InviteButton({
  label = getTexts(SESSION_TEXTS).start,
  className,
  ref,
  onClick
}: InviteButtonProps) {
  const classes = className ? `e-chip invite-button ${className}` : 'e-chip invite-button';

  return (
    <button
      ref={ref}
      type="button"
      className={classes}
      aria-haspopup="dialog"
      onClick={() => onClick?.()}
    >
      <Icon symbol={USER_PLUS_ICON_SYMBOL} />
      <span className="invite-button__label">{label}</span>
    </button>
  );
}
