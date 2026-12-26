import { reloadPage } from '../history/actions';
import { getTexts } from '../language/language';
import { TOAST_TEXTS } from './texts';
import { showToast } from './toastSlice';

/**
 * Shows the toast of a part of the app whose code failed to load, offline or after a deploy, such
 * as « Partage indisponible · Recharger ». The browser keeps the failure of a module until the page
 * reloads, which the action of the toast does.
 *
 * @param message - Text of the toast, in the language of the app.
 * @returns The action to dispatch.
 */
export const showUnavailableToast = (message: string) =>
  showToast({
    message,
    tone: 'error',
    action: { label: getTexts(TOAST_TEXTS).reload, dispatched: reloadPage() }
  });
