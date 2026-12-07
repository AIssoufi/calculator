/** Parameters of {@link getFocusReturnTarget}. */
interface GetFocusReturnTargetParams {
  /** What had the focus when the panel opened, as `document.activeElement` gave it. */
  opener: Element | null;
  /** Document of the page. */
  ownerDocument: Pick<Document, 'body'>;
}

/**
 * Gives the element that takes the focus back once the panel closes: the one that had it when the
 * panel opened, such as « Réglages » or a key typed before `?`, while it is still in the page.
 *
 * @returns The element, or `null` when the focus was on the page itself or the element is gone.
 */
export const getFocusReturnTarget = ({
  opener,
  ownerDocument
}: GetFocusReturnTargetParams): HTMLElement | null => {
  const isOpenerShown =
    opener instanceof HTMLElement && opener.isConnected && opener !== ownerDocument.body;

  return isOpenerShown ? opener : null;
};

/** Parameters of {@link scrollToChild}. */
interface ScrollToChildParams {
  /** The element that scrolls, such as the body of the panel. */
  container: Element;
  /** The element inside it to bring to its top, such as the heading of the shortcuts. */
  child: Element;
}

/**
 * Scrolls a container until one of its descendants stands at its top, as far as it scrolls, and
 * nothing else: `scrollIntoView` would scroll the panel too, its title and « Fermer » out of
 * sight in a phone in landscape.
 */
export const scrollToChild = ({ container, child }: ScrollToChildParams): void => {
  const offset = child.getBoundingClientRect().top - container.getBoundingClientRect().top;

  if (!Number.isFinite(offset)) {
    return;
  }

  container.scrollTop += offset;
};
