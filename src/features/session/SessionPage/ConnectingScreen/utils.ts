import { ANONYMOUS_CONNECTING_TITLE, ELISION_PATTERN } from './constants';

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

  const preposition = ELISION_PATTERN.test(hostName) ? "d'" : 'de ';

  return `Connexion à la session ${preposition}${hostName}…`;
};
