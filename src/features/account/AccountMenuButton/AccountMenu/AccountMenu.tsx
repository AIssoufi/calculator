import { useEffect, useId, useRef, type KeyboardEvent } from 'react';

import { useAppDispatch } from '../../../../app/hooks';
import { Icon } from '../../../../components/Icon';
import { SHORTCUTS_LABEL } from '../../../settings/constants';
import { SETTINGS_BUTTONS } from '../../../settings/SettingsButton/constants';
import { openSettingsPanel } from '../../../settings/settingsSlice';
import { signOutRequested } from '../../actions';
import { ACCOUNT_PATH } from '../../constants';
import { ACCOUNT_ICON_PATH, MENU_TEXTS, SIGN_OUT_ICON_PATH } from '../../lazyConstants';
import type { AccountUser, MenuFocus } from '../../types';
import { getMenuItemIndex } from '../../utils/menu';
import { describeAccount } from '../../utils/user';

/** Parameters of the closing of the menu. */
export interface MenuCloseParams {
  /** Whether the focus goes back to the avatar, after Escape or a choice that stays on the page. */
  returnFocus: boolean;
}

/** Props of {@link AccountMenu}. */
interface AccountMenuProps {
  /** The signed-in user, whose name heads the menu; without one, nothing renders. @default null */
  user?: AccountUser | null;
  /** The id of the list of the items, which the avatar button controls. */
  id?: string;
  /** The id of the avatar button, which names the menu. */
  labelledBy?: string;
  /** The item that takes the focus as the menu opens. @default 'first' */
  initialFocus?: MenuFocus;
  /** Closes the menu. */
  onClose?: (params: MenuCloseParams) => void;
}

/** Closing of a menu rendered without a button: nothing to close. */
const ignoreClose = () => {};

/** The selector of the items of the menu. */
const MENU_ITEM_SELECTOR = '[role="menuitem"]';

/** Gives the items of the menu, in their order. */
const getMenuItems = (menu: HTMLElement | null) => [
  ...(menu?.querySelectorAll<HTMLElement>(MENU_ITEM_SELECTOR) ?? [])
];

/**
 * Renders the account menu under the avatar (Menu guideline, MainSignedIn mockup, journal J9): the
 * name of the user and « adam@issoufi.fr · connecté avec Google » on top, then « Mon compte »,
 * « Raccourcis clavier » and « Se déconnecter ». It follows the WAI-ARIA menu pattern: the arrows,
 * Home and End move the focus between the items, Escape closes it and gives the focus back to the
 * avatar, Tab closes it and goes on from the avatar. Renders nothing without a user. Must be rendered inside a
 * react-redux `<Provider>`.
 */
export function AccountMenu({
  user = null,
  id,
  labelledBy,
  initialFocus = 'first',
  onClose = ignoreClose
}: AccountMenuProps) {
  const dispatch = useAppDispatch();
  const itemsRef = useRef<HTMLDivElement>(null);
  const headId = useId();

  const getItems = () => getMenuItems(itemsRef.current);

  useEffect(() => {
    const items = getMenuItems(itemsRef.current);
    const focused = initialFocus === 'last' ? items.at(-1) : items[0];

    focused?.focus();
  }, [initialFocus]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose({ returnFocus: true });

      return;
    }

    // The focus goes back to the avatar before the browser moves it: Tab then goes on from the
    // avatar to what follows it, Shift Tab to what precedes it, as from a closed menu.
    if (event.key === 'Tab') {
      onClose({ returnFocus: true });

      return;
    }

    const items = getItems();
    const next = getMenuItemIndex({
      key: event.key,
      current: items.findIndex(item => item === document.activeElement),
      count: items.length
    });

    if (next === null) {
      return;
    }

    event.preventDefault();
    items[next].focus();
  };

  if (user === null) {
    return null;
  }

  const showShortcuts = () => {
    onClose({ returnFocus: true });
    dispatch(openSettingsPanel('shortcuts'));
  };

  const signOut = () => {
    onClose({ returnFocus: true });
    dispatch(signOutRequested());
  };

  return (
    <div className="e-menu account-menu">
      <div id={headId} className="e-menu__head">
        <div>
          <p className="account-menu__name">{user.name}</p>
          <p className="account-menu__details">{describeAccount(user)}</p>
        </div>
      </div>
      <div
        ref={itemsRef}
        id={id}
        role="menu"
        aria-labelledby={labelledBy}
        aria-describedby={headId}
        className="account-menu__items"
        onKeyDown={handleKeyDown}
      >
        <a role="menuitem" tabIndex={-1} href={ACCOUNT_PATH} className="e-menu__item">
          <Icon path={ACCOUNT_ICON_PATH} />
          {MENU_TEXTS.account}
        </a>
        <button
          type="button"
          role="menuitem"
          tabIndex={-1}
          className="e-menu__item"
          onClick={showShortcuts}
        >
          <Icon symbol={SETTINGS_BUTTONS.shortcuts.iconSymbol} />
          {SHORTCUTS_LABEL}
        </button>
        <button
          type="button"
          role="menuitem"
          tabIndex={-1}
          className="e-menu__item"
          onClick={signOut}
        >
          <Icon path={SIGN_OUT_ICON_PATH} />
          {MENU_TEXTS.signOut}
        </button>
      </div>
    </div>
  );
}
