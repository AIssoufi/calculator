/** Name of the button that closes the panel, as in the Settings mockup. */
export const CLOSE_LABEL = 'Fermer';

/** `x`: closing the panel, as in the Settings mockup. */
export const CLOSE_ICON_PATH = 'M18 6 6 18M6 6l12 12';

/** Classes of the panel where the window shows it as a modal: wider than `bp-wide`, and high. */
export const MODAL_CLASS_NAME = 'e-modal settings';

/** Classes of the panel where the window shows it as a sheet from the bottom (`Sheet` guideline). */
export const SHEET_CLASS_NAME = 'e-sheet settings';

/** Class of the body of the panel, which scrolls under its header. */
export const BODY_CLASS_NAME = 'settings__body';

/**
 * The body of the panel, where a drag scrolls it and never moves the sheet, as the list of the
 * history does.
 */
export const BODY_SELECTOR = `.${BODY_CLASS_NAME}`;
