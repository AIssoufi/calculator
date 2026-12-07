/**
 * Gives the classes of the live region of a toast: the region of the page hides while a sheet is
 * open, which shows its own.
 *
 * @param inSheet - Whether the region is in a sheet.
 * @returns The classes of the region.
 */
export const getRegionClassName = (inSheet = false): string =>
  inSheet ? 'toast-region' : 'toast-region toast-region--page';

/**
 * Gives the classes of a toast: the toast of the design system, with its icon in `neon-red` for a
 * failure.
 *
 * @param isFailure - Whether the toast says that something failed.
 * @returns The classes of the toast.
 */
export const getToastClassName = (isFailure = false): string =>
  isFailure ? 'e-toast e-toast--error' : 'e-toast';

/** Parameters of {@link getFocusOrigin}. */
interface GetFocusOriginParams {
  /** Element that the focus left for the region: the `relatedTarget` of its `focusin`. */
  previous?: EventTarget | null;
  /** Region of the toast, which the focus entered. */
  region?: Element | null;
}

/**
 * Gives the element that the focus came from when it entered the region of a toast, so that it
 * goes back there once « Annuler » removes the toast: a row of the history or the search field.
 *
 * @returns The element outside the region, or `null` when the focus moved inside it or came from
 * nowhere, such as a click on a toast that nothing held the focus before.
 */
export const getFocusOrigin = ({
  previous = null,
  region = null
}: GetFocusOriginParams = {}): HTMLElement | null => {
  const isOutsideElement = previous instanceof HTMLElement && !region?.contains(previous);

  return isOutsideElement ? previous : null;
};

/**
 * Gives the focus back to an element, when it is still on the page.
 *
 * @param element - Element that held the focus, or `null`.
 */
export const restoreFocus = (element: HTMLElement | null = null): void => {
  if (element?.isConnected) {
    element.focus();
  }
};
