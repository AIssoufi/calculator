import type { AccountUser } from './types';

/** A user signed in with Google, as the Worker gives it. */
export const TEST_USER: AccountUser = Object.freeze({
  name: 'Adam Issoufi',
  email: 'adam@issoufi.fr',
  displayName: 'Adam',
  provider: 'google'
});

/**
 * Stubs `fetch` with a Worker that accepts every call of the account: an empty JSON answer.
 *
 * @returns The mock of `fetch`, which records the calls.
 */
export const stubAcceptingWorker = () => {
  const send = vi.fn<typeof fetch>(async () => Response.json({ status: true }));

  vi.stubGlobal('fetch', send);

  return send;
};

/**
 * Stubs `fetch` with a Worker that refuses every call, as one whose accounts are off: a 503.
 *
 * @returns The mock of `fetch`.
 */
export const stubRefusingWorker = () => {
  const send = vi.fn<typeof fetch>(async () => new Response(null, { status: 503 }));

  vi.stubGlobal('fetch', send);

  return send;
};

/**
 * Makes the browser of the tests refuse its local storage, as one that blocks the storage of
 * sites: reading `localStorage` throws a `SecurityError`, until `vi.restoreAllMocks()`.
 *
 * @returns The spy of the getter of `localStorage`.
 */
export const refuseLocalStorage = () =>
  vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
    throw new DOMException('The operation is insecure.', 'SecurityError');
  });
