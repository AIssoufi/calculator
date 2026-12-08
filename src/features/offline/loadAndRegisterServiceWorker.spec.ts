import { REGISTRATION_FAILED_WARNING } from './constants';
import { loadAndRegisterServiceWorker } from './loadAndRegisterServiceWorker';
import type { ServiceWorkerRegistrar, TrustedTypePolicyFactory } from './types';

/** The worker of the production site. */
const SCRIPT_URL = 'https://calculator.issoufi.fr/sw.js';

/** Path of the chunk that the loader fetches, from this file. */
const REGISTRATION_MODULE = './registerServiceWorker';

/** The error of a chunk that fails to load, offline or after a deployment. */
const CHUNK_LOAD_ERROR = new TypeError('Failed to fetch dynamically imported module');

/** A fake `navigator`, whose `serviceWorker.register` resolves, or rejects with `error`. */
const createFakeNavigator = (error?: Error) => {
  const register = vi.fn<ServiceWorkerRegistrar['register']>(() =>
    error ? Promise.reject(error) : Promise.resolve({})
  );

  return {
    navigator: { serviceWorker: { register } satisfies ServiceWorkerRegistrar },
    register
  };
};

describe('loadAndRegisterServiceWorker', () => {
  afterEach(() => {
    vi.doUnmock(REGISTRATION_MODULE);
    vi.resetModules();
    vi.restoreAllMocks();
  });

  it('loads the registration and registers the worker of the given URL', async () => {
    const { navigator, register } = createFakeNavigator();

    await expect(loadAndRegisterServiceWorker({ navigator, scriptUrl: SCRIPT_URL })).resolves.toBe(
      true
    );
    expect(register).toHaveBeenCalledExactlyOnceWith(SCRIPT_URL);
  });

  it('gives the registration the Trusted Types of the browser', async () => {
    const { navigator, register } = createFakeNavigator();
    const trustedScriptUrl = { toString: () => SCRIPT_URL };
    const trustedTypes: TrustedTypePolicyFactory = {
      createPolicy: () => ({ createScriptURL: () => trustedScriptUrl })
    };

    await loadAndRegisterServiceWorker({ navigator, trustedTypes, scriptUrl: SCRIPT_URL });

    expect(register).toHaveBeenCalledExactlyOnceWith(trustedScriptUrl);
  });

  it('registers nothing, silently, without parameters or service workers', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await expect(loadAndRegisterServiceWorker()).resolves.toBe(false);
    await expect(loadAndRegisterServiceWorker({})).resolves.toBe(false);
    await expect(loadAndRegisterServiceWorker({ navigator: {} })).resolves.toBe(false);
    expect(warn).not.toHaveBeenCalled();
  });

  it('resolves with the warning of the registration when the browser refuses the worker', async () => {
    const error = new DOMException('The operation is insecure.', 'SecurityError');
    const { navigator } = createFakeNavigator(error);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await expect(loadAndRegisterServiceWorker({ navigator, scriptUrl: SCRIPT_URL })).resolves.toBe(
      false
    );
    expect(warn).toHaveBeenCalledExactlyOnceWith(REGISTRATION_FAILED_WARNING, error);
  });

  it('registers nothing and resolves, silently, when the chunk does not load', async () => {
    vi.resetModules();
    vi.doMock(REGISTRATION_MODULE, () => {
      throw CHUNK_LOAD_ERROR;
    });
    const { navigator, register } = createFakeNavigator();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(loadAndRegisterServiceWorker({ navigator, scriptUrl: SCRIPT_URL })).resolves.toBe(
      false
    );
    expect(register).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });
});
