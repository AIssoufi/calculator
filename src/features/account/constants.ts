import type { SocialProvider } from './types';

/**
 * The key of the flag that a sign-in leaves in the local storage, and a sign-out takes away: only
 * with it does the app ask the Worker for the session, so that a visitor who never signed in sends
 * no request (R12 of `REPONSES.md`, decision 0015).
 */
export const SIGNED_IN_FLAG_KEY = 'calculator.signedIn';

/** The value of {@link SIGNED_IN_FLAG_KEY} while it is set. */
export const SIGNED_IN_FLAG_VALUE = '1';

/** The path of « Mon compte », which the Worker answers with the page of the app (journal J12). */
export const ACCOUNT_PATH = '/compte';

/** The path of the calculator, where a sign-out or a deletion leads. */
export const HOME_PATH = '/';

/**
 * The parameter of the address that the Worker sends a refused sign-in back to, with the service
 * that refused it; Better Auth adds `error` with its reason. The app reads both, then takes them
 * out of the address.
 */
export const SIGN_IN_FAILURE_PARAM = 'connexion';

/** The parameter that Better Auth adds to the address of a failed sign-in. */
export const SIGN_IN_ERROR_PARAM = 'error';

/** The services of the sign-in dialog, in the order of the SignIn mockup. */
export const SOCIAL_PROVIDERS: readonly SocialProvider[] = ['google', 'github'];

/** The label of the chip of the header, and of the link of the history (Main mockup). */
export const SIGN_IN_LABEL = 'Se connecter';

/** `log-in`: the icon of « Se connecter » in the header (Main mockup). */
export const SIGN_IN_ICON_PATH = 'M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3';

/** The toasts of a call that the Worker refused or could not receive. */
export const ACCOUNT_FAILURE_TOASTS = Object.freeze({
  signOut: 'Déconnexion impossible',
  deletion: 'Suppression impossible',
  displayName: 'Prénom non enregistré'
});

/** The toast of a new first name that the Worker kept, as « Note enregistrée » for a note. */
export const DISPLAY_NAME_SAVED_TOAST = 'Prénom enregistré';

/**
 * The toast of a part of the account that failed to load, as « Réglages indisponibles », with
 * « Recharger ».
 */
export const ACCOUNT_UNAVAILABLE_TOAST = 'Compte indisponible';

/**
 * The windows where the header keeps « Raccourcis clavier » and « Réglages » only, a phone upright
 * or in landscape: the history sheet holds « Se connecter » and the avatar there (M12).
 */
export const COMPACT_LAYOUT_QUERY = '(max-width: 600px), (max-height: 500px)';

/**
 * The texts of the history panel and sheet about the account: « Les calculs restent sur cet
 * appareil. Se connecter pour les retrouver partout. » (Main and MobileHistory mockups).
 */
export const HISTORY_SIGN_IN_TEXTS = Object.freeze({
  link: SIGN_IN_LABEL,
  end: ' pour les retrouver partout.'
});
