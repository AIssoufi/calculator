import { sessionCheckStarted, signInOpened } from './accountSlice';
import { SIGNED_IN_FLAG_KEY } from './constants';
import { startAccount } from './startAccount';

const SITE = 'https://calculator.issoufi.fr';

/** Starts the account on a page, with or without the flag of a sign-in. */
const start = ({ href, isFlagSet = false }: { href: string; isFlagSet?: boolean }) => {
  const storage = new Map<string, string>(isFlagSet ? [[SIGNED_IN_FLAG_KEY, '1']] : []);
  const dispatch = vi.fn();
  const replaceAddress = vi.fn();

  startAccount({
    dispatch,
    storage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => void storage.set(key, value),
      removeItem: key => void storage.delete(key)
    },
    href,
    replaceAddress
  });

  return { dispatch, replaceAddress, storage };
};

describe('startAccount', () => {
  it('does nothing for a visitor who never signed in', () => {
    const { dispatch, replaceAddress } = start({ href: `${SITE}/?c=abc` });

    expect(dispatch).not.toHaveBeenCalled();
    expect(replaceAddress).not.toHaveBeenCalled();
  });

  it('asks for the session with the flag of a sign-in', () => {
    const { dispatch } = start({ href: `${SITE}/`, isFlagSet: true });

    expect(dispatch).toHaveBeenCalledWith(sessionCheckStarted());
  });

  it('opens the sign-in dialog on a refusal, takes the flag away, and cleans the address', () => {
    const { dispatch, replaceAddress, storage } = start({
      href: `${SITE}/?c=abc&connexion=github&error=access_denied`,
      isFlagSet: true
    });

    expect(replaceAddress).toHaveBeenCalledWith('/?c=abc');
    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(dispatch).toHaveBeenCalledWith(signInOpened({ failedProvider: 'github' }));
    expect(storage.has(SIGNED_IN_FLAG_KEY)).toBe(false);
  });

  it('cleans an error without a service, and still checks a session it may have', () => {
    const { dispatch, replaceAddress } = start({
      href: `${SITE}/?error=state_mismatch`,
      isFlagSet: true
    });

    expect(replaceAddress).toHaveBeenCalledWith('/');
    expect(dispatch).toHaveBeenCalledWith(sessionCheckStarted());
  });

  it('works without a storage', () => {
    const dispatch = vi.fn();

    startAccount({ dispatch, storage: null, href: `${SITE}/`, replaceAddress: vi.fn() });

    expect(dispatch).not.toHaveBeenCalled();
  });
});
