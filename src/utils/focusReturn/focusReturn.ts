/** Parameters of {@link getFocusReturnTarget}. */
interface GetFocusReturnTargetParams {
  /** What had the focus when the dialog opened, as `document.activeElement` gave it. */
  opener: Element | null;
  /** Document of the page. */
  ownerDocument: Pick<Document, 'body'>;
}

/**
 * Gives the element that takes the focus back once a dialog closes: the one that had it when the
 * dialog opened, such as « Réglages », « Se connecter » or a key typed before `?`, while it is
 * still in the page.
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
