/*
 * The constants of the parts of the account that load on demand: the client of the Worker, the
 * account menu, « Mon compte » and the texts about the user. They stay apart from `constants.ts`,
 * which the main script loads: a module shared by the main script and a chunk loads whole with the
 * main script, every one of its constants included.
 */

import { ACCOUNT_TEXTS } from './texts';
import type { SocialProvider } from './types';

/** The routes of Better Auth in the Worker (docs/deployment/accounts.md). */
export const AUTH_PATHS = Object.freeze({
  session: '/api/auth/get-session',
  signIn: '/api/auth/sign-in/social',
  signOut: '/api/auth/sign-out',
  updateUser: '/api/auth/update-user',
  deleteUser: '/api/auth/delete-user'
});

/** The name of each service, as the texts of the mockups write it. */
export const PROVIDER_NAMES: Readonly<Record<SocialProvider, string>> = Object.freeze({
  google: 'Google',
  github: 'GitHub'
});

/** `log-out`: the icon of « Se déconnecter » (MainSignedIn and Account mockups). */
export const SIGN_OUT_ICON_PATH = 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9';

/** `user`: the icon of « Mon compte » in the menu (MainSignedIn mockup). */
export const ACCOUNT_ICON_PATH =
  'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z';

/**
 * The texts of the account menu that are its own (Menu guideline, MainSignedIn mockup):
 * « Raccourcis clavier » is the label of the button of the header.
 */
export const MENU_TEXTS = Object.freeze({
  account: 'Mon compte',
  signOut: 'Se déconnecter'
});

/** The text that tells which service the user signed in with: « connecté avec Google ». */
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

/**
 * The texts of the history panel and sheet about the account: « Les calculs restent sur cet
 * appareil. Se connecter pour les retrouver partout. » (Main and MobileHistory mockups).
 */
export const HISTORY_SIGN_IN_TEXTS = Object.freeze({
  link: ACCOUNT_TEXTS.signIn,
  end: ' pour les retrouver partout.'
});
