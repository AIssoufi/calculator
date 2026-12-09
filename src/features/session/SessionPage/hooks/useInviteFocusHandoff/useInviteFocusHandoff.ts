import { type RefCallback, useCallback, useLayoutEffect, useRef } from 'react';

import { focusInviteOpener, isFocused } from '../../inviteFocus';

/**
 * Keeps the focus on the button that opens Inviter when the page puts another one in its place:
 * « Calculer à plusieurs » of a session being created gives way to « Inviter » once the session
 * runs, or to « Inviter quelqu'un d'autre » under the keys of a phone. Inviter closed before that
 * gives the focus back to « Calculer à plusieurs », which would otherwise take it away from the page
 * as it goes (#351). The button that leaves notes, through its ref, whether it held the focus; the
 * page then gives it to the first button that opens Inviter and can take it, before it paints.
 *
 * @returns The ref of the button that may leave, which must stay the same between renders.
 */
export const useInviteFocusHandoff = (): RefCallback<HTMLElement> => {
  const hadFocusRef = useRef(false);

  // React detaches the ref of a button that leaves before it takes the button out of the page,
  // while the button still holds the focus.
  const trackLeavingButton = useCallback(
    (button: HTMLElement | null) => () => {
      hadFocusRef.current = isFocused(button);
    },
    []
  );

  useLayoutEffect(() => {
    if (!hadFocusRef.current) {
      return;
    }

    hadFocusRef.current = false;
    focusInviteOpener(document);
  });

  return trackLeavingButton;
};
