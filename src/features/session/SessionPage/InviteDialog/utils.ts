import { HOST_COLOR } from '../../participantColors';
import type { Participant } from '../../types';
import { toOfName, toThatName } from '../utils';
import { DRAFT_HOST_ID, HOST_DESCRIPTION, HOST_FOOTNOTE, SHARE_ABORT_ERROR } from './constants';

/** Parameters of {@link getInviteTexts}. */
export interface GetInviteTextsParams {
  /** Whether the dialog is the one of the host, rather than of a guest. */
  isHost: boolean;
  /** First name of the host, which a guest reads, or `null` when the page does not know it. */
  hostName: string | null;
}

/** The sentences of Inviter around its controls. */
export interface InviteTexts {
  /** What the link does, under the title. */
  description: string;
  /** Small print under the buttons. */
  footnote: string;
}

/**
 * Gives the sentences of Inviter: those of the Invite mockup for the host, and for a guest the same
 * ones about the calculator and the session of the host, which only the host ends (écart #281).
 *
 * @returns The sentences, with « de » and « que » elided before a vowel or an « h ».
 * @example
 * getInviteTexts({ isHost: false, hostName: 'Adam' }).footnote;
 * // "Le lien cesse de fonctionner dès qu'Adam termine la session. Personne n'a besoin de compte…"
 */
export const getInviteTexts = ({ isHost, hostName }: GetInviteTextsParams): InviteTexts => {
  if (isHost) {
    return { description: HOST_DESCRIPTION, footnote: HOST_FOOTNOTE };
  }

  const calculator =
    hostName === null ? 'cette calculatrice' : `la calculatrice ${toOfName(hostName)}`;
  const ender = hostName === null ? "que l'hôte" : toThatName(hostName);

  return {
    description: `Toute personne qui a ce lien rejoint ${calculator}. Elle voit votre curseur et vos calculs, vous voyez les siens.`,
    footnote: `Le lien cesse de fonctionner dès ${ender} termine la session. Personne n'a besoin de compte pour rejoindre.`
  };
};

/**
 * Tells whether a share menu of the system failed, rather than being closed without sharing, which
 * says nothing.
 *
 * @param error - What `navigator.share` rejected with.
 * @returns `false` for an `AbortError` only.
 */
export const isShareFailure = (error: unknown): boolean =>
  !(error instanceof DOMException && error.name === SHARE_ABORT_ERROR);

/**
 * Tells whether the element that had the focus when the dialog opened can take it back when it
 * closes: a button still in the page, not the body, which held the focus when « Calculer à
 * plusieurs » of the solo calculator went with its page.
 *
 * @param element - The element that had the focus, or `null`.
 * @returns `true` for an element of the page other than the body.
 */
export const isFocusReturnTarget = (element: Element | null): element is HTMLElement =>
  element instanceof HTMLElement && element.isConnected && element !== element.ownerDocument.body;

/**
 * Tells whether the browser can copy a text to the clipboard.
 *
 * @param clipboard - `navigator.clipboard`, absent on a page that is not secure.
 * @returns Whether it has `writeText`.
 */
export const canWriteText = (clipboard: Partial<Clipboard> | undefined): boolean =>
  typeof clipboard?.writeText === 'function';

/**
 * Gives the participants that Inviter lists while the session does not exist yet: the host alone,
 * with the first name being typed.
 *
 * @param name - First name in the field.
 * @returns The host.
 */
export const toDraftParticipants = (name: string): Participant[] => [
  { id: DRAFT_HOST_ID, name, color: HOST_COLOR, isHost: true, isConnected: true }
];
