import { useEffect } from 'react';

import { KEYBOARD_CLICK_DETAIL } from '../../../../features/calculator/constants';
import { isRepeatPress, readPress, type Press } from './utils';

/**
 * Ignores, on the whole page, the second press of a double press that has just closed a screen, so
 * that it never reaches the key or the link that this screen covered (decision of #442). Neither
 * the keyboard nor several presses on a button that stays are concerned. An ignored press does
 * nothing, does not restart the delay, and leaves no focus on what it touched, so that Enter still
 * means `=`. Call it once, above all pages.
 *
 * @example useRepeatPressGuard();
 */
export const useRepeatPressGuard = () => {
  useEffect(() => {
    let previousPress: Press | null = null;

    const guard = (event: MouseEvent) => {
      if (event.detail === KEYBOARD_CLICK_DETAIL) {
        return;
      }

      const press = readPress(event);

      if (isRepeatPress({ press, previousPress })) {
        event.preventDefault();
        event.stopPropagation();
        press.element?.blur();
        return;
      }

      previousPress = press;
    };

    document.addEventListener('click', guard, true);

    return () => document.removeEventListener('click', guard, true);
  }, []);
};
