/** Label of the button of a toast that puts back what an action removed. */
export const UNDO_LABEL = 'Annuler';

/**
 * CSS variables of the times a toast stays, without and with an action such as « Annuler » (`Toast`
 * guideline).
 */
export const TOAST_DURATION_TOKENS = Object.freeze({
  plain: '--dur-toast',
  withAction: '--dur-undo'
});

/** `check`: a toast of success. */
export const CHECK_ICON_PATH = 'M20 6 9 17l-5-5';

/** `circle-alert`: a toast of failure (`Toast` guideline). */
export const ALERT_ICON_PATH = 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01';
