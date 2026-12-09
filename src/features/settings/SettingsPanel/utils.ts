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
