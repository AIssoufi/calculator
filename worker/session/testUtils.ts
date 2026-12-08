import { calculatorSlice } from '../../src/features/calculator/calculatorSlice';
import type { HelloMessage } from '../../src/features/session/types';
import type { OpenSession, Seat } from './types';

/** Secrets of the browsers of the tests, each a random identifier of 128 bits in base64url. */
export const SECRETS = Object.freeze({
  adam: 'AdamAdamAdamAdamAdam00',
  sarah: 'SarahSarahSarahSarah00',
  leo: 'LeoLeoLeoLeoLeoLeoLe00',
  mia: 'MiaMiaMiaMiaMiaMiaMi00',
  zoe: 'ZoeZoeZoeZoeZoeZoeZo00'
});

/** The host of the tests, Adam, connected. */
export const HOST: Readonly<Seat> = Object.freeze({
  id: 'p-adam',
  secret: SECRETS.adam,
  name: 'Adam',
  color: 'ink',
  isHost: true,
  disconnectedAt: null
});

/** A guest, Sarah, connected. */
export const SARAH: Readonly<Seat> = Object.freeze({
  id: 'p-sarah',
  secret: SECRETS.sarah,
  name: 'Sarah',
  color: 'peer-1',
  isHost: false,
  disconnectedAt: null
});

/** A second guest, Léo, connected. */
export const LEO: Readonly<Seat> = Object.freeze({
  id: 'p-leo',
  secret: SECRETS.leo,
  name: 'Léo',
  color: 'peer-2',
  isHost: false,
  disconnectedAt: null
});

/** A third guest, Mia, connected. */
export const MIA: Readonly<Seat> = Object.freeze({
  id: 'p-mia',
  secret: SECRETS.mia,
  name: 'Mia',
  color: 'peer-3',
  isHost: false,
  disconnectedAt: null
});

/**
 * Builds a running session, with Adam alone as its host, a calculator at rest and guests who may
 * calculate, unless the overrides say otherwise.
 *
 * @param overrides - Fields that replace those of the default session.
 * @returns The session.
 */
export const createOpenSession = (overrides: Partial<OpenSession> = {}): OpenSession => ({
  status: 'open',
  calculator: calculatorSlice.getInitialState(),
  seats: [HOST],
  guestRole: 'calculate',
  removedSecrets: [],
  ...overrides
});

/**
 * Builds the hello of a browser, which joins as Zoé unless the overrides say otherwise.
 *
 * @param overrides - Fields that replace those of the default hello.
 * @returns The hello.
 */
export const createHello = (overrides: Partial<HelloMessage> = {}): HelloMessage => ({
  type: 'hello',
  intent: 'join',
  secret: SECRETS.zoe,
  name: 'Zoé',
  ...overrides
});
