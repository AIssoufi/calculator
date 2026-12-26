import type { SocialProvider } from './types';

/**
 * The key of the flag that a sign-in leaves in the local storage, and a sign-out takes away: only
 * with it does the app ask the Worker for the session, so that a visitor who never signed in sends
 * no request (decision 0015).
 */
export const SIGNED_IN_FLAG_KEY = 'calculator.signedIn';

/** The value of {@link SIGNED_IN_FLAG_KEY} while it is set. */
export const SIGNED_IN_FLAG_VALUE = '1';

/** The path of « Mon compte », which the Worker answers with the page of the app. */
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

/**
 * `log-in`: the icon of « Se connecter » in the header (Main mockup), drawn by a symbol of
 * `index.html`.
 */
export const SIGN_IN_ICON_SYMBOL = '#log-in-icon';

/**
 * The windows where the header keeps « Raccourcis clavier » and « Réglages » only, a phone upright
 * or in landscape: the history sheet holds « Se connecter » and the avatar there.
 */
export const COMPACT_LAYOUT_QUERY = '(max-width: 600px), (max-height: 500px)';
