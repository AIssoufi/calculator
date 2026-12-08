import type { SocialProvider } from './types';

/**
 * The key of the flag that a sign-in leaves in the local storage, and a sign-out takes away: only
 * with it does the app ask the Worker for the session, so that a visitor who never signed in sends
 * no request (R12 of `REPONSES.md`, decision 0015).
 */
export const SIGNED_IN_FLAG_KEY = 'calculator.signedIn';

/** The value of {@link SIGNED_IN_FLAG_KEY} while it is set. */
export const SIGNED_IN_FLAG_VALUE = '1';

/** The routes of Better Auth in the Worker (docs/deployment.md, « Accounts »). */
export const AUTH_PATHS = Object.freeze({
  session: '/api/auth/get-session',
  signIn: '/api/auth/sign-in/social',
  signOut: '/api/auth/sign-out',
  updateUser: '/api/auth/update-user',
  deleteUser: '/api/auth/delete-user'
});

/** The path of « Mon compte », which the Worker answers with the page of the app (journal J12). */
export const ACCOUNT_PATH = '/compte';

/** The path of the privacy page, a static page without script (journal J12). */
export const PRIVACY_PATH = '/confidentialite';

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

/** The name of each service, as the texts of the mockups write it. */
export const PROVIDER_NAMES: Readonly<Record<SocialProvider, string>> = Object.freeze({
  google: 'Google',
  github: 'GitHub'
});

/** The label of the chip of the header, and of the link of the history (Main mockup). */
export const SIGN_IN_LABEL = 'Se connecter';

/** `log-in`: the icon of « Se connecter » in the header (Main mockup). */
export const SIGN_IN_ICON_PATH = 'M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3';

/** `log-out`: the icon of « Se déconnecter » (MainSignedIn and Account mockups). */
export const SIGN_OUT_ICON_PATH = 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9';

/** `user`: the icon of « Mon compte » in the menu (MainSignedIn mockup). */
export const ACCOUNT_ICON_PATH =
  'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z';

/**
 * The texts of the account menu that are its own (Menu guideline, MainSignedIn mockup, journal J9):
 * « Raccourcis clavier » is the label of the button of the header.
 */
export const MENU_TEXTS = Object.freeze({
  account: 'Mon compte',
  signOut: 'Se déconnecter'
});

/** The text that tells which service the user signed in with: « connecté avec Google » (M13). */
export const CONNECTED_WITH_PREFIX = 'connecté avec';

/** The text between the e-mail address and the service, in the menu and on « Mon compte ». */
export const DETAILS_SEPARATOR = ' · ';

/**
 * The start of the name of the avatar button: « Compte d'Adam Issoufi » (MainSignedIn mockup), and
 * « Compte de Paul Martin » before a consonant.
 */
export const ACCOUNT_BUTTON_LABEL_PREFIXES = Object.freeze({
  beforeVowel: "Compte d'",
  beforeConsonant: 'Compte de '
});

/** The first letters before which French writes « d' » rather than « de »: vowels and a mute h. */
export const ELIDING_INITIAL = /^[aeiouyhàâäéèêëîïôöùûüÿæœ]/i;

/** The toast of a sign-out or a deletion that the Worker refused or could not receive. */
export const ACCOUNT_FAILURE_TOASTS = Object.freeze({
  signOut: 'Déconnexion impossible',
  deletion: 'Suppression impossible',
  displayName: 'Prénom non enregistré'
});
