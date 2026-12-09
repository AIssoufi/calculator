import {
  BYTE_VALUE_COUNT,
  HEX_DIGITS_PER_BYTE,
  HEX_RADIX,
  UUID_BYTE_COUNT,
  UUID_GROUP_LENGTHS,
  UUID_GROUP_SEPARATOR,
  UUID_VARIANT_BYTE,
  UUID_VARIANT_MASK,
  UUID_VARIANT_RFC,
  UUID_VERSION_4,
  UUID_VERSION_BYTE,
  UUID_VERSION_MASK
} from '../constants';

/** The parts of the Web Crypto API that {@link createEntryId} uses, each of which may be missing. */
export type EntryIdCrypto = Partial<Pick<Crypto, 'randomUUID' | 'getRandomValues'>>;

/**
 * Gives the Web Crypto API of the page. It reads the global `crypto` rather than
 * `globalThis.crypto`, which the types of the Workers runtime, with which the specs of the Worker
 * run the reducer of the history, do not declare.
 */
const getPageCrypto = (): EntryIdCrypto | undefined => {
  const hasCrypto = typeof crypto !== 'undefined';

  return hasCrypto ? crypto : undefined;
};

/** Writes 16 bytes as a UUID, in five groups of hexadecimal digits. */
const formatUuid = (bytes: Uint8Array): string => {
  const digits = Array.from(bytes, byte =>
    byte.toString(HEX_RADIX).padStart(HEX_DIGITS_PER_BYTE, '0')
  ).join('');
  let start = 0;

  return UUID_GROUP_LENGTHS.map(length => {
    const group = digits.slice(start, start + length);
    start += length;
    return group;
  }).join(UUID_GROUP_SEPARATOR);
};

/** Fills 16 bytes with random values, from the Web Crypto API or, without it, `Math.random`. */
const getRandomBytes = (cryptoApi: EntryIdCrypto | undefined): Uint8Array => {
  const bytes = new Uint8Array(UUID_BYTE_COUNT);

  if (cryptoApi?.getRandomValues) {
    return cryptoApi.getRandomValues(bytes);
  }

  return bytes.map(() => Math.floor(Math.random() * BYTE_VALUE_COUNT));
};

/**
 * Makes the identifier of a history entry (0018): `crypto.randomUUID()` where the browser has it,
 * otherwise a version 4 UUID built from random bytes, since `randomUUID` exists only in a secure
 * context, and a missing one must never stop a calculation from being recorded.
 *
 * @param cryptoApi - The Web Crypto API to use. Defaults to the one of the page.
 * @returns A version 4 UUID, such as `'3b241101-e2bb-4255-8caf-4136c566a962'`.
 */
export const createEntryId = (cryptoApi: EntryIdCrypto | undefined = getPageCrypto()): string => {
  if (cryptoApi?.randomUUID) {
    return cryptoApi.randomUUID();
  }

  const bytes = getRandomBytes(cryptoApi);
  bytes[UUID_VERSION_BYTE] = (bytes[UUID_VERSION_BYTE] & UUID_VERSION_MASK) | UUID_VERSION_4;
  bytes[UUID_VARIANT_BYTE] = (bytes[UUID_VARIANT_BYTE] & UUID_VARIANT_MASK) | UUID_VARIANT_RFC;

  return formatUuid(bytes);
};
