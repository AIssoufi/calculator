import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent
} from 'react';

import { useAppSelector } from '../../../app/hooks';
import { Avatar } from '../../../components/Avatar';
import { ESCAPE_KEY } from '../../shortcuts/constants';
import { selectAccountUser } from '../accountSlice';
import type { MenuFocus } from '../types';
import { getMenuOpeningFocus, isMenuCovered } from '../utils/menu';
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
 * second press or a press anywhere else closes it. Escape closes it too, wherever the focus is, and
 * gives the focus back to the avatar; it closes nothing under the menu, such as the history sheet.
 * Renders nothing while no user is signed in. Must be rendered inside a react-redux `<Provider>`.
 */
export function AccountMenuButton({ placement = 'below' }: AccountMenuButtonProps) {
  const user = useAppSelector(selectAccountUser);
  const [openFocus, setOpenFocus] = useState<MenuFocus | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const buttonId = useId();
  const menuId = useId();
  const isOpen = openFocus !== null;

  const close = ({ returnFocus }: MenuCloseParams) => {
    setOpenFocus(null);

    if (returnFocus) {
      buttonRef.current?.focus();
    }
  };

  const closeOnEscape = useEffectEvent((event: KeyboardEvent) => {
    const isUnhandledEscape = event.key === ESCAPE_KEY && !event.defaultPrevented;
    // A dialog that opened by itself above the menu is on top: Escape closes it, not the menu.
    const closesMenu = isUnhandledEscape && !isMenuCovered(containerRef.current);

    if (!closesMenu) {
      return;
    }

    // Cancelled, the key neither closes the dialog that holds the menu nor plays C.
    event.preventDefault();
    close({ returnFocus: true });
  });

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

    const handleKeyDown = (event: KeyboardEvent) => {
      closeOnEscape(event);
    };

    document.addEventListener('pointerdown', closeOnPressOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', closeOnPressOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  if (user === null) {
    return null;
  }

  const toggle = () => {
    setOpenFocus(current => (current === null ? 'first' : null));
  };

  const openWithArrow = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const focus = getMenuOpeningFocus(event.key);

    if (focus === null) {
      return;
    }

    event.preventDefault();
    setOpenFocus(focus);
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
