import { RANDOM_ID_BYTES, SEAT_STORAGE_KEY_PREFIX } from './constants';
import { isRandomId, normalizeName } from '../protocol';

/** The methods of the Web Storage API that the seat of a tab uses. */
export type SeatStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** What a tab keeps of its seat in a session. */
export interface StoredSeat {
  /** Secret of the browser, which gives the seat back after a dropped connection or a reload. */
  secret: string;
  /** First name the participant entered with, or `null` before they chose to join. */
  name: string | null;
  /** First name of the host, which the page « Connexion à la session d'Adam… » names, if known. */
  hostName: string | null;
  /**
   * When the tab first entered the session, in milliseconds since the epoch: the panel « Historique
   * de la session » lists the calculations made since. Left out before the tab entered.
   */
  joinedAt?: number;
}

/** Parameters of {@link readSeat}. */
export interface ReadSeatParams {
  /** Storage of the tab, or `null` when the browser refuses it. */
  storage: SeatStorage | null;
  /** Identifier of the session. */
  sessionId: string;
}

/** Parameters of {@link writeSeat}. */
export interface WriteSeatParams extends ReadSeatParams {
  /** The seat. */
  seat: StoredSeat;
}

/** Gives the key under which the tab keeps its seat in a session. */
const toStorageKey = (sessionId: string) => `${SEAT_STORAGE_KEY_PREFIX}${sessionId}`;

/** Writes bytes in base64url, without padding. */
const toBase64Url = (bytes: Uint8Array): string =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');

/**
 * Makes a new random identifier of 128 bits in base64url, as the secret of a browser in a session
 * is written (`RANDOM_ID_PATTERN`).
 *
 * @returns 22 characters of base64url.
 */
export const createRandomId = (): string =>
  toBase64Url(crypto.getRandomValues(new Uint8Array(RANDOM_ID_BYTES)));

/** Tells whether a stored value is an object with a secret, whatever its type. */
const hasSecret = (
  value: unknown
): value is { secret: unknown; name?: unknown; hostName?: unknown; joinedAt?: unknown } =>
  typeof value === 'object' && value !== null && 'secret' in value;

/** Tells whether a stored value is a time: a whole number of milliseconds since the epoch. */
const isTime = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

/**
 * Reads the seat that the tab keeps in a session.
 *
 * @returns The seat, or `null` when the tab keeps none, the storage is refused, or what it holds
 * cannot be read, such as a secret that is not a random identifier.
 */
export const readSeat = ({ storage, sessionId }: ReadSeatParams): StoredSeat | null => {
  try {
    const text = storage?.getItem(toStorageKey(sessionId));
    const value: unknown = text ? JSON.parse(text) : null;

    if (!hasSecret(value)) {
      return null;
    }

    const { secret } = value;

    if (!isRandomId(secret)) {
      return null;
    }

    return {
      secret,
      name: normalizeName(value.name),
      hostName: normalizeName(value.hostName),
      ...(isTime(value.joinedAt) ? { joinedAt: value.joinedAt } : {})
    };
  } catch {
    return null;
  }
};

/**
 * Keeps the seat of the tab in a session; a storage that is full or refused keeps nothing, and the
 * next reload enters the session as a new participant.
 */
export const writeSeat = ({ storage, sessionId, seat }: WriteSeatParams): void => {
  try {
    storage?.setItem(toStorageKey(sessionId), JSON.stringify(seat));
  } catch {
    // The seat stays in memory for this visit.
  }
};

/** Forgets the seat of the tab in a session, once it left it or the session closed. */
export const forgetSeat = ({ storage, sessionId }: ReadSeatParams): void => {
  try {
    storage?.removeItem(toStorageKey(sessionId));
  } catch {
    // Nothing to forget in a storage the browser refuses.
  }
};
