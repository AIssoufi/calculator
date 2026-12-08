import { REGISTRATION_FAILED_WARNING, SERVICE_WORKER_PATH } from './constants';
import { registerServiceWorker } from './registerServiceWorker';
import type {
  ServiceWorkerNavigator,
  ServiceWorkerRegistrar,
  TrustedTypePolicyFactory
} from './types';

/** The worker of the production site. */
const SCRIPT_URL = 'https://calculator.issoufi.fr/sw.js';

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

describe('registerServiceWorker', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('registers nothing, silently, where the browser has no service workers', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await expect(registerServiceWorker()).resolves.toBe(false);
    await expect(registerServiceWorker({ scriptUrl: SCRIPT_URL })).resolves.toBe(false);
    await expect(registerServiceWorker({ navigator: {} })).resolves.toBe(false);
    await expect(
      registerServiceWorker({ navigator: { serviceWorker: undefined }, scriptUrl: SCRIPT_URL })
    ).resolves.toBe(false);
    expect(warn).not.toHaveBeenCalled();
  });

  it('warns and resolves when the browser refuses to give its service workers', async () => {
    const error = new DOMException('The operation is insecure.', 'SecurityError');
    const navigator: ServiceWorkerNavigator = {
      get serviceWorker(): ServiceWorkerRegistrar {
        throw error;
      }
    };
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await expect(registerServiceWorker({ navigator, scriptUrl: SCRIPT_URL })).resolves.toBe(false);
    expect(warn).toHaveBeenCalledExactlyOnceWith(REGISTRATION_FAILED_WARNING, error);
  });

  it('registers the worker of the given URL where the browser has no Trusted Types', async () => {
    const { navigator, register } = createFakeNavigator();

    await expect(registerServiceWorker({ navigator, scriptUrl: SCRIPT_URL })).resolves.toBe(true);
    expect(register).toHaveBeenCalledExactlyOnceWith(SCRIPT_URL);
  });

  it('registers the sw.js of the root of the build by default', async () => {
    const { navigator, register } = createFakeNavigator();

    await registerServiceWorker({ navigator });

    const [scriptUrl] = register.mock.calls[0];

    expect(String(scriptUrl)).toBe(new URL(SERVICE_WORKER_PATH, import.meta.url).href);
    expect(String(scriptUrl)).toMatch(/\/sw\.js$/);
  });

  it('registers a script URL of Trusted Types where they exist', async () => {
    const { navigator, register } = createFakeNavigator();
    const trustedScriptUrl = { toString: () => SCRIPT_URL };
    const trustedTypes: TrustedTypePolicyFactory = {
      createPolicy: () => ({ createScriptURL: () => trustedScriptUrl })
    };

    await registerServiceWorker({ navigator, trustedTypes, scriptUrl: SCRIPT_URL });

    expect(register).toHaveBeenCalledExactlyOnceWith(trustedScriptUrl);
  });

  it('warns and resolves when the browser refuses the worker', async () => {
    const error = new DOMException('The operation is insecure.', 'SecurityError');
    const { navigator } = createFakeNavigator(error);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await expect(registerServiceWorker({ navigator, scriptUrl: SCRIPT_URL })).resolves.toBe(false);
    expect(warn).toHaveBeenCalledExactlyOnceWith(REGISTRATION_FAILED_WARNING, error);
  });

  it('warns and registers nothing when the browser refuses the policy', async () => {
    const { navigator, register } = createFakeNavigator();
    const error = new TypeError('Policy "service-worker" disallowed.');
    const trustedTypes: TrustedTypePolicyFactory = {
      createPolicy: () => {
        throw error;
      }
    };
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await expect(
      registerServiceWorker({ navigator, trustedTypes, scriptUrl: SCRIPT_URL })
    ).resolves.toBe(false);
    expect(register).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledExactlyOnceWith(REGISTRATION_FAILED_WARNING, error);
  });
});
