import {
  requestAccountDeletion,
  requestDisplayNameChange,
  requestSession,
  requestSettingsChange,
  requestSignIn,
  requestSignOut,
  type Fetch
} from './api';

const SITE = 'https://calculator.issoufi.fr';
const GITHUB_ADDRESS = 'https://github.com/login/oauth/authorize?client_id=x&state=y';

/** A `fetch` that answers every request with one response, and records the requests. */
const answerWith = (response: Response | (() => Response)) =>
  vi.fn<Fetch>(async () => (typeof response === 'function' ? response() : response.clone()));

/** A `fetch` whose network fails, as offline. */
const offline = vi.fn<Fetch>(async () => {
  throw new TypeError('Failed to fetch');
});

/** The path, the method and the JSON body of the request of a `fetch`. */
const readRequest = (send: ReturnType<typeof answerWith>) => {
  const [path, init] = send.mock.calls[0];

  return {
    path,
    method: init?.method ?? 'GET',
    body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined
  };
};

describe('requestSession', () => {
  it('reads the signed-in user', async () => {
    const send = answerWith(
      Response.json({
        user: { name: 'Ada Lovelace', email: 'ada@example.org', displayName: 'Ada' },
        session: { provider: 'github' }
      })
    );

    await expect(requestSession({ fetch: send })).resolves.toEqual({
      name: 'Ada Lovelace',
      email: 'ada@example.org',
      displayName: 'Ada',
      provider: 'github'
    });
    expect(readRequest(send)).toMatchObject({ path: '/api/auth/get-session', method: 'GET' });
  });

  it('gives no user when the session ended', async () => {
    await expect(requestSession({ fetch: answerWith(Response.json(null)) })).resolves.toBeNull();
  });

  it('gives no user for an answer of another shape', async () => {
    await expect(
      requestSession({ fetch: answerWith(Response.json({ user: 'ada' })) })
    ).resolves.toBeNull();
  });

  it('fails on an error of the Worker, such as the 503 of accounts that are off', async () => {
    await expect(
      requestSession({ fetch: answerWith(new Response(null, { status: 503 })) })
    ).rejects.toThrow('answered 503');
  });

  it('fails on an answer that is not JSON', async () => {
    await expect(requestSession({ fetch: answerWith(new Response('<html>')) })).rejects.toThrow();
  });

  it('fails offline', async () => {
    await expect(requestSession({ fetch: offline })).rejects.toThrow('Failed to fetch');
  });
});

describe('requestSignIn', () => {
  it('gives the address of the service, with the screen of origin to come back to', async () => {
    const send = answerWith(Response.json({ url: GITHUB_ADDRESS, redirect: false }));

    await expect(
      requestSignIn({ provider: 'github', href: `${SITE}/?c=abc`, fetch: send })
    ).resolves.toBe(GITHUB_ADDRESS);
    expect(readRequest(send)).toEqual({
      path: '/api/auth/sign-in/social',
      method: 'POST',
      body: {
        provider: 'github',
        callbackURL: '/?c=abc',
        errorCallbackURL: '/?c=abc&connexion=github',
        disableRedirect: true
      }
    });
    expect(send.mock.calls[0][1]?.headers).toEqual({ 'Content-Type': 'application/json' });
  });

  it('asks the service to lead to « Mon compte » for a visitor who opened it (#260)', async () => {
    const send = answerWith(Response.json({ url: GITHUB_ADDRESS, redirect: false }));

    await requestSignIn({
      provider: 'google',
      href: `${SITE}/?c=abc`,
      returnsToAccount: true,
      fetch: send
    });

    expect(readRequest(send).body).toEqual({
      provider: 'google',
      callbackURL: '/compte',
      errorCallbackURL: '/compte?connexion=google',
      disableRedirect: true
    });
  });

  it.each([{}, { url: '' }, { url: 42 }, null])('fails on an answer %j', async body => {
    await expect(
      requestSignIn({
        provider: 'google',
        href: `${SITE}/`,
        fetch: answerWith(Response.json(body))
      })
    ).rejects.toThrow('gave no address');
  });

  it('fails when the Worker refuses', async () => {
    await expect(
      requestSignIn({
        provider: 'google',
        href: `${SITE}/`,
        fetch: answerWith(new Response(null, { status: 404 }))
      })
    ).rejects.toThrow('answered 404');
  });
});

describe('the other calls', () => {
  it('signs out', async () => {
    const send = answerWith(Response.json({ success: true }));

    await requestSignOut({ fetch: send });

    expect(readRequest(send)).toEqual({ path: '/api/auth/sign-out', method: 'POST', body: {} });
  });

  it('changes the first name', async () => {
    const send = answerWith(Response.json({ status: true }));

    await requestDisplayNameChange({ displayName: 'Grace', fetch: send });

    expect(readRequest(send)).toEqual({
      path: '/api/auth/update-user',
      method: 'POST',
      body: { displayName: 'Grace' }
    });
  });

  it('keeps the settings, or clears them once their sync is off', async () => {
    const keeping = answerWith(Response.json({ status: true }));
    const clearing = answerWith(Response.json({ status: true }));

    await requestSettingsChange({ settings: '{"effects":"soft"}', fetch: keeping });
    await requestSettingsChange({ settings: null, fetch: clearing });

    expect(readRequest(keeping)).toEqual({
      path: '/api/auth/update-user',
      method: 'POST',
      body: { settings: '{"effects":"soft"}' }
    });
    expect(readRequest(clearing).body).toEqual({ settings: null });
    await expect(requestSettingsChange({ settings: null, fetch: offline })).rejects.toThrow();
  });

  it('deletes the account', async () => {
    const send = answerWith(Response.json({ success: true }));

    await requestAccountDeletion({ fetch: send });

    expect(readRequest(send)).toEqual({ path: '/api/auth/delete-user', method: 'POST', body: {} });
  });

  it('fails when the Worker refuses or the network fails', async () => {
    const refusal = answerWith(new Response(null, { status: 401 }));

    await expect(requestSignOut({ fetch: refusal })).rejects.toThrow('answered 401');
    await expect(requestAccountDeletion({ fetch: offline })).rejects.toThrow();
    await expect(requestDisplayNameChange({ displayName: 'x', fetch: refusal })).rejects.toThrow();
  });
});
