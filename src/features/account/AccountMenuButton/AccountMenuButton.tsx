import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';

import { useAppSelector } from '../../../app/hooks';
import { Avatar } from '../../../components/Avatar';
import { selectAccountUser } from '../accountSlice';
import type { MenuFocus } from '../types';
import { getMenuOpeningFocus } from '../utils/menu';
import { getAccountButtonLabel } from '../utils/user';
import { AccountMenu, type MenuCloseParams } from './AccountMenu';
import './AccountMenuButton.css';

/** Where the account menu opens from the avatar. */
export type MenuPlacement = 'below' | 'above';

/** Props of {@link AccountMenuButton}. */
interface AccountMenuButtonProps {
  /**
   * Where the menu opens: under the avatar in the header, above it at the bottom of the history
   * sheet. @default 'below'
   */
  placement?: MenuPlacement;
}

/**
 * Renders the avatar of the signed-in user, a menu button named « Compte d'Adam Issoufi »
 * (MainSignedIn mockup), and the account menu while it is open, aligned on its right edge. A press
 * or Enter opens the menu on its first item, ArrowDown on the first and ArrowUp on the last, a
 * second press or a press anywhere else closes it. Renders nothing while no user is signed in.
 * Must be rendered inside a react-redux `<Provider>`.
 */
export function AccountMenuButton({ placement = 'below' }: AccountMenuButtonProps) {
  const user = useAppSelector(selectAccountUser);
  const [openFocus, setOpenFocus] = useState<MenuFocus | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const buttonId = useId();
  const menuId = useId();
  const isOpen = openFocus !== null;

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const closeOnPressOutside = (event: PointerEvent) => {
      const isInside =
        event.target instanceof Node && containerRef.current?.contains(event.target) === true;

      if (!isInside) {
        setOpenFocus(null);
      }
    };

    document.addEventListener('pointerdown', closeOnPressOutside);

    return () => {
      document.removeEventListener('pointerdown', closeOnPressOutside);
    };
  }, [isOpen]);

  if (user === null) {
    return null;
  }

  const toggle = () => {
    setOpenFocus(current => (current === null ? 'first' : null));
  };

  const openWithArrow = (event: KeyboardEvent<HTMLButtonElement>) => {
    const focus = getMenuOpeningFocus(event.key);

    if (focus === null) {
      return;
    }

    event.preventDefault();
    setOpenFocus(focus);
  };

  const close = ({ returnFocus }: MenuCloseParams) => {
    setOpenFocus(null);

    if (returnFocus) {
      buttonRef.current?.focus();
    }
  };

  return (
    <div ref={containerRef} className={`account-menu-button account-menu-button--${placement}`}>
      <button
        ref={buttonRef}
        id={buttonId}
        type="button"
        className="account-menu-button__avatar"
        aria-label={getAccountButtonLabel(user)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        onClick={toggle}
        onKeyDown={openWithArrow}
      >
        <Avatar name={user.name} size="target" isSelf isDecorative />
      </button>
      {openFocus !== null && (
        <AccountMenu
          id={menuId}
          labelledBy={buttonId}
          user={user}
          initialFocus={openFocus}
          onClose={close}
        />
      )}
    </div>
  );
}
