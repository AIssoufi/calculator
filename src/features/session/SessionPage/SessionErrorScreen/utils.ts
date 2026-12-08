import type { SessionClosedReason } from '../../types';
import { ERROR_ACTION_LABELS, TIME_LOCALE } from './constants';
import type { ErrorAction, ErrorContent } from './types';

/** Writes a time as the page gives it, « 01:00 ». */
const TIME_FORMAT = new Intl.DateTimeFormat(TIME_LOCALE, { hour: '2-digit', minute: '2-digit' });

/** The buttons of a session that closed: back to the solo calculator, or to it with the history. */
const CALCULATOR_ACTIONS: Pick<ErrorContent, 'primary' | 'secondary'> = {
  primary: { label: ERROR_ACTION_LABELS.openCalculator, kind: 'solo' },
  secondary: { label: ERROR_ACTION_LABELS.openHistory, kind: 'history' }
};

/** « Réessayer », for a session full or unavailable. */
const RETRY_ACTION: ErrorAction = { label: ERROR_ACTION_LABELS.retry, kind: 'retry' };

/** Parameters of {@link getErrorContent}. */
export interface GetErrorContentParams {
  /** Why the browser is not, or no longer, in the session. */
  reason: SessionClosedReason;
  /** First name of the host, which the page names, or `null` when unknown. */
  hostName: string | null;
  /** When the sessions run again, in milliseconds since 1970, for the reason `unavailable`. */
  retryAt: number | null;
}

/**
 * Writes the time at which the sessions come back, in the time of the device.
 *
 * @param time - The time, in milliseconds since 1970.
 * @returns « 01:00 », or `null` for a time that is not a valid date.
 */
export const formatRetryTime = (time: number): string | null => {
  const date = new Date(time);

  return Number.isNaN(date.getTime()) ? null : TIME_FORMAT.format(date);
};

/** Says when the sessions come back, or that the service does not answer without a time. */
const describeUnavailable = (retryAt: number | null): string => {
  const time = retryAt === null ? null : formatRetryTime(retryAt);

  if (time === null) {
    return 'Le service des sessions ne répond pas. Réessayez dans quelques minutes. La calculatrice fonctionne seule en attendant.';
  }

  return `Le service des sessions a atteint sa limite du jour. Elles reviennent à ${time}. La calculatrice fonctionne seule en attendant.`;
};

/**
 * Gives what the page ErrorSession says for a reason, in the words of its mockup, the host named
 * when known, and its two buttons; the reason `unavailable`, which the mockup does not draw, says
 * when the sessions come back.
 *
 * @returns The title, the text and the buttons.
 * @example
 * getErrorContent({ reason: 'ended', hostName: 'Adam', retryAt: null }).title;
 * // 'Cette session est terminée'
 */
export const getErrorContent = ({
  reason,
  hostName,
  retryAt
}: GetErrorContentParams): ErrorContent => {
  switch (reason) {
    case 'full':
      return {
        title: 'La session est complète',
        text: 'Quatre personnes calculent déjà ensemble. Réessayez quand une place se libère, ou calculez seul en attendant.',
        primary: RETRY_ACTION,
        secondary: { label: ERROR_ACTION_LABELS.soloWhileWaiting, kind: 'solo' }
      };
    case 'ended':
      return {
        title: 'Cette session est terminée',
        text: `${hostName ?? "L'hôte"} a terminé la session. Les calculs faits ensemble restent dans l'historique de chaque personne.`,
        ...CALCULATOR_ACTIONS
      };
    case 'inactive':
      return {
        title: 'Cette session s’est fermée',
        text: "Personne n'a calculé pendant 30 minutes. Les calculs faits ensemble restent dans votre historique.",
        ...CALCULATOR_ACTIONS
      };
    case 'removed':
      return {
        title: hostName
          ? `${hostName} vous a retiré de la session`
          : 'Vous avez été retiré de la session',
        text: 'Vous ne voyez plus la calculatrice partagée. Vos calculs faits ensemble restent dans votre historique.',
        ...CALCULATOR_ACTIONS
      };
    case 'disconnected':
      return {
        title: 'Vous avez été déconnecté de la session',
        text: "La connexion n'est pas revenue dans la minute. Si la session continue, rouvrez le lien d'invitation.",
        primary: { label: ERROR_ACTION_LABELS.reopenLink, kind: 'retry' },
        secondary: { label: ERROR_ACTION_LABELS.solo, kind: 'solo' }
      };
    case 'unavailable':
      return {
        title: 'Les sessions sont indisponibles pour le moment',
        text: describeUnavailable(retryAt),
        primary: { label: ERROR_ACTION_LABELS.solo, kind: 'solo' },
        secondary: RETRY_ACTION
      };
    case 'unknown':
    default:
      return {
        title: 'Cette session n’existe plus',
        text: 'Le lien est peut-être incomplet, ou la session est terminée depuis longtemps. Demandez un nouveau lien à la personne qui vous a invité.',
        ...CALCULATOR_ACTIONS
      };
  }
};
