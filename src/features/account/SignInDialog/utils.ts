import { PROVIDER_NAMES } from '../lazyConstants';
import type { SocialProvider } from '../types';
import { SIGN_IN_DIALOG_TEXTS } from './constants';

/**
 * Gives the text of the refusal banner of the sign-in dialog (SignIn mockup, « Connexion
 * refusée »).
 *
 * @param provider - The service that refused or cancelled the sign-in.
 * @returns « La connexion avec GitHub n'a pas abouti. Réessayez ou choisissez un autre compte. »
 */
export const describeSignInFailure = (provider: SocialProvider) =>
  `La connexion avec ${PROVIDER_NAMES[provider]} n'a pas abouti. Réessayez ou choisissez un autre compte.`;

/**
 * Gives the label of the button of a service: « Continuer avec Google ».
 *
 * @param provider - The service of the button.
 * @returns The label.
 */
export const getContinueLabel = (provider: SocialProvider) =>
  `${SIGN_IN_DIALOG_TEXTS.continueWith} ${PROVIDER_NAMES[provider]}`;
