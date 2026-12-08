import { toOfName } from '../utils';

/** Parameters of {@link getSessionSummary}. */
export interface GetSessionSummaryParams {
  /** Whether this browser hosts the session. */
  isHost: boolean;
  /** First name of the host, which a guest reads, or `null` when the page does not know it. */
  hostName: string | null;
  /** How many participants the session holds, this browser included. */
  count: number;
}

/**
 * Gives the line after the pill « En direct » in the header: « Votre session · 2 participants » for
 * the host (Collab mockup), and for a guest the session of the host, « Session d'Adam · 2
 * participants » (écart #281), with the participants in the singular or the plural.
 *
 * @returns The line.
 * @example
 * getSessionSummary({ isHost: false, hostName: 'Sarah', count: 1 });
 * // 'Session de Sarah · 1 participant'
 */
export const getSessionSummary = ({ isHost, hostName, count }: GetSessionSummaryParams): string => {
  const participants = count === 1 ? '1 participant' : `${Math.max(count, 0)} participants`;

  if (isHost) {
    return `Votre session · ${participants}`;
  }

  if (hostName === null) {
    return `Session partagée · ${participants}`;
  }

  return `Session ${toOfName(hostName)} · ${participants}`;
};
