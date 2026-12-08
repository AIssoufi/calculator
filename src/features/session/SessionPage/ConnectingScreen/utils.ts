import { toOfName } from '../utils';
import { ANONYMOUS_CONNECTING_TITLE } from './constants';

/**
 * Gives the title of the page Connecting, after the host of the session when known, with « de »
 * elided before a vowel or an « h »: « d'Adam », « de Sarah ».
 *
 * @param hostName - First name of the host, or `null` while the session is not known yet.
 * @returns « Connexion à la session d'Adam… », or the title without a name.
 */
export const getConnectingTitle = (hostName: string | null): string => {
  if (!hostName) {
    return ANONYMOUS_CONNECTING_TITLE;
  }

  return `Connexion à la session ${toOfName(hostName)}…`;
};
