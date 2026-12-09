import { MAX_NAME_LENGTH } from '../../constants';
import { normalizeName } from '../../protocol';
import type { Participant } from '../../types';
import { NAMES_LOCALE } from '../constants';
import { ANONYMOUS_INVITATION_TITLE, WHITESPACE_RUN_PATTERN } from './constants';

/** Joins first names as French writes a list: « Adam », « Adam et Sarah », « Adam, Sarah et Karim ». */
const NAMES_FORMAT = new Intl.ListFormat(NAMES_LOCALE, { style: 'long', type: 'conjunction' });

/**
 * Gives the title of the page « Rejoindre », after the host of the session.
 *
 * @param hostName - First name of the host, or `null` when the session names none.
 * @returns « Adam vous invite à calculer ensemble », or a title without a name.
 */
export const getInvitationTitle = (hostName: string | null): string =>
  hostName ? `${hostName} vous invite à calculer ensemble` : ANONYMOUS_INVITATION_TITLE;

/**
 * Tells who is already in the session, in the words of the Join mockup for two participants or
 * more, and in the singular for one.
 *
 * @param participants - The participants, the host first.
 * @returns The sentence, or an empty text without a participant.
 * @example
 * describeParticipants([adam, sarah]);
 * // 'Adam et Sarah sont déjà dans la session. Vous verrez leurs curseurs et ils verront vos touches.'
 */
export const describeParticipants = (participants: readonly Participant[]): string => {
  const names = NAMES_FORMAT.format(participants.map(participant => participant.name));

  if (participants.length === 0) {
    return '';
  }

  if (participants.length === 1) {
    return `${names} est déjà dans la session. Vous verrez son curseur et vos touches apparaîtront sur son écran.`;
  }

  return `${names} sont déjà dans la session. Vous verrez leurs curseurs et ils verront vos touches.`;
};

/**
 * Gives the first name that the field of « Rejoindre » proposes to a signed-in person: the first
 * name of the account, its spaces cleaned, cut to the length that a session accepts, since an
 * account may keep a longer one from before « Mon compte » took that length at most (#310).
 *
 * @param accountName - The first name of the account, of any type, or nothing for a visitor.
 * @returns The first name to propose, or an empty text when there is none, or none that a session
 * would accept, such as one with a control character.
 * @example
 * proposeAccountName('  Adam   Issoufi '); // 'Adam Issoufi'
 * proposeAccountName(undefined); // ''
 */
export const proposeAccountName = (accountName: unknown): string => {
  if (typeof accountName !== 'string') {
    return '';
  }

  const cleanedName = accountName.replace(WHITESPACE_RUN_PATTERN, ' ').trim();
  const shortenedName = [...cleanedName].slice(0, MAX_NAME_LENGTH).join('');

  return normalizeName(shortenedName) ?? '';
};
