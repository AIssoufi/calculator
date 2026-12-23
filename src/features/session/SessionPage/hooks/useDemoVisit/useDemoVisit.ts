import { useEffect, useRef, useState } from 'react';

import { focusInviteOpener } from '../../inviteFocus';

/** What {@link useDemoVisit} gives. */
export interface DemoVisit {
  /** Whether the demonstration shows. */
  isOpen: boolean;
  /** Opens it, on an entry of its own in the history of the browser. */
  open: () => void;
  /** Leaves it, as the Back button of the browser does. */
  leave: () => void;
}

/**
 * Opens and leaves the demonstration of a shared session (decision of #414). It takes an entry of
 * the history of the browser at the same address, so that Back leaves it rather than the site,
 * and a reload gives the calculator. Once left, « Calculer à plusieurs » takes the focus.
 *
 * @returns Whether the demonstration shows, and the ways in and out.
 */
export const useDemoVisit = (): DemoVisit => {
  const [isOpen, setIsOpen] = useState(false);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const close = () => setIsOpen(false);

    window.addEventListener('popstate', close);

    return () => window.removeEventListener('popstate', close);
  }, [isOpen]);

  useEffect(() => {
    const isJustLeft = wasOpenRef.current && !isOpen;

    wasOpenRef.current = isOpen;

    if (isJustLeft) {
      focusInviteOpener(document);
    }
  }, [isOpen]);

  return {
    isOpen,
    open: () => {
      window.history.pushState(null, '', window.location.href);
      setIsOpen(true);
    },
    leave: () => {
      setIsOpen(false);
      window.history.back();
    }
  };
};
