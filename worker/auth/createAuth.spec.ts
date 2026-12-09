import type { DatabaseSync } from 'node:sqlite';

import { createAuth, readAuthSecrets, type Auth } from './createAuth';
import { readUserId } from './readUserId';
import { createTestDatabase, readRows } from './testUtils';
import type { Env } from '../types';

const SITE = 'https://calculator.issoufi.fr';
const SECRET = 'a-secret-of-the-tests-long-enough-for-better-auth';
const GITHUB = { clientId: 'github-id', clientSecret: 'github-secret' };
const GOOGLE = { clientId: 'google-id', clientSecret: 'google-secret' };

// The profile that the fake GitHub gives, with what the app must never keep: the photo, and the
// tokens of the exchange.
const GITHUB_PROFILE = {
  id: 1815,
  login: 'ada',
  name: 'Ada Lovelace',
  email: 'ada@example.org',
  avatar_url: 'https://avatars.githubusercontent.com/u/1815'
};
const GITHUB_TOKENS = {
  access_token: 'gho_access',
  refresh_token: 'ghr_refresh',
  token_type: 'bearer',
  scope: 'read:user,user:email'
};

/** Answers the requests that Better Auth sends to GitHub, as GitHub does. */
const fakeGitHub = async (input: RequestInfo | URL) => {
  const url = String(input instanceof Request ? input.url : input);

  if (url.startsWith('https://github.com/login/oauth/access_token')) {
    return Response.json(GITHUB_TOKENS);
  }

  if (url === 'https://api.github.com/user') {
    return Response.json(GITHUB_PROFILE);
  }

  if (url === 'https://api.github.com/user/emails') {
    return Response.json([{ email: GITHUB_PROFILE.email, primary: true, verified: true }]);
  }

  return new Response('Not found', { status: 404 });
};

/** The cookies of a response, as `name=value` pairs that a browser sends back. */
const readCookies = (response: Response) =>
  response.headers.getSetCookie().map(cookie => cookie.split(';')[0]);

/** Parameters of {@link request}. */
interface RequestParams {
  /** The instance of Better Auth. */
  auth: Auth;
  /** The path under `/api/auth`, with its query. */
  path: string;
  /** The JSON body of a POST; without one, the request is a GET. */
  body?: unknown;
  /** The cookies to send. */
  cookies?: string[];
}

/** Sends a request of the app to Better Auth, from the page of the site. */
const request = ({ auth, path, body, cookies = [] }: RequestParams) =>
  auth.handler(
    new Request(`${SITE}/api/auth${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        Origin: SITE,
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (a browser of the tests)',
        'X-Forwarded-For': '203.0.113.7',
        Cookie: cookies.join('; ')
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    })
  );

/** Signs in with the fake GitHub, from « Continuer avec GitHub » to the callback. */
const signInWithGitHub = async (auth: Auth) => {
  const start = await request({
    auth,
    path: '/sign-in/social',
    body: { provider: 'github', callbackURL: '/compte', errorCallbackURL: '/?connexion=github' }
  });
  const { url } = (await start.json()) as { url: string };
  const state = new URL(url).searchParams.get('state');
  const callback = await request({
    auth,
    path: `/callback/github?code=the-code&state=${state}`,
    cookies: readCookies(start)
  });

  return { start, url, callback, cookies: readCookies(callback) };
};

let database: DatabaseSync;
let auth: Auth;

beforeEach(() => {
  database = createTestDatabase();
  auth = createAuth({
    database,
    secrets: { secret: SECRET, providers: { github: GITHUB, google: GOOGLE } },
    baseURL: SITE
  });
  vi.stubGlobal('fetch', vi.fn(fakeGitHub));
});

afterEach(() => {
  vi.unstubAllGlobals();
  database.close();
});

describe('createAuth', () => {
  it('sends the user to GitHub with the client of the app and the callback of the site', async () => {
    const { url } = await signInWithGitHub(auth);
    const authorize = new URL(url);

    expect(authorize.origin + authorize.pathname).toBe('https://github.com/login/oauth/authorize');
    expect(authorize.searchParams.get('client_id')).toBe(GITHUB.clientId);
    expect(authorize.searchParams.get('redirect_uri')).toBe(`${SITE}/api/auth/callback/github`);
  });

  it('sends the user to Google with the callback of the site', async () => {
    const start = await request({
      auth,
      path: '/sign-in/social',
      body: { provider: 'google', callbackURL: '/' }
    });
    const authorize = new URL(((await start.json()) as { url: string }).url);

    expect(authorize.hostname).toBe('accounts.google.com');
    expect(authorize.searchParams.get('redirect_uri')).toBe(`${SITE}/api/auth/callback/google`);
  });

  it('refuses a service the app does not offer', async () => {
    const start = await request({
      auth,
      path: '/sign-in/social',
      body: { provider: 'facebook', callbackURL: '/' }
    });

    expect(start.ok).toBe(false);
  });

  it('brings the user back to the screen of origin with a session cookie', async () => {
    const { callback } = await signInWithGitHub(auth);
    const sessionCookie = callback.headers
      .getSetCookie()
      .find(cookie => cookie.includes('session_token='));

    expect(callback.status).toBe(302);
    expect(callback.headers.get('Location')).toBe('/compte');
    expect(sessionCookie).toMatch(/^__Secure-better-auth\.session_token=/);
    expect(sessionCookie).toMatch(/; HttpOnly/i);
    expect(sessionCookie).toMatch(/; Secure/i);
    expect(sessionCookie).toMatch(/; SameSite=Lax/i);
  });

  it('keeps the name and the e-mail address, never the photo, the IP address, the browser or the tokens', async () => {
    await signInWithGitHub(auth);

    const [user] = readRows({ database, table: 'user' });
    const [session] = readRows({ database, table: 'session' });
    const [account] = readRows({ database, table: 'account' });

    expect(user).toMatchObject({
      name: 'Ada Lovelace',
      email: 'ada@example.org',
      displayName: 'Ada',
      image: null
    });
    expect(session).toMatchObject({ ipAddress: null, userAgent: null, provider: 'github' });
    expect(account).toMatchObject({
      providerId: 'github',
      accountId: String(GITHUB_PROFILE.id),
      accessToken: null,
      refreshToken: null,
      idToken: null,
      accessTokenExpiresAt: null,
      refreshTokenExpiresAt: null,
      scope: null,
      password: null
    });
  });

  it('signs the same user in again without keeping the new tokens', async () => {
    await signInWithGitHub(auth);
    const second = await signInWithGitHub(auth);

    expect(second.callback.status).toBe(302);
    expect(readRows({ database, table: 'user' })).toHaveLength(1);
    expect(readRows({ database, table: 'session' })).toHaveLength(2);
    expect(readRows({ database, table: 'account' })[0]).toMatchObject({
      accessToken: null,
      scope: null
    });
  });

  it('gives the session of a signed-in user, with the service it was opened with', async () => {
    const { cookies } = await signInWithGitHub(auth);
    const response = await request({ auth, path: '/get-session', cookies });
    const { user, session } = (await response.json()) as {
      user: Record<string, unknown>;
      session: Record<string, unknown>;
    };

    expect(user).toMatchObject({
      name: 'Ada Lovelace',
      email: 'ada@example.org',
      displayName: 'Ada'
    });
    expect(user.image ?? null).toBeNull();
    expect(session.provider).toBe('github');
  });

  it('gives no session without its cookie', async () => {
    const response = await request({ auth, path: '/get-session' });

    expect(await response.json()).toBeNull();
  });

  it('changes the first name shown in the sessions, cleaned, and never takes a photo', async () => {
    const { cookies } = await signInWithGitHub(auth);

    const update = await request({
      auth,
      path: '/update-user',
      body: { displayName: '  Grace   Ada ', image: 'https://example.org/photo.png' },
      cookies
    });

    expect(update.ok).toBe(true);
    expect(readRows({ database, table: 'user' })[0]).toMatchObject({
      displayName: 'Grace Ada',
      image: null
    });
  });

  it('keeps the first name when the new one holds only spaces', async () => {
    const { cookies } = await signInWithGitHub(auth);

    await request({ auth, path: '/update-user', body: { displayName: '   ' }, cookies });

    expect(readRows({ database, table: 'user' })[0]).toMatchObject({ displayName: 'Ada' });
  });

  it('keeps the known settings alone, which the session gives back', async () => {
    const { cookies } = await signInWithGitHub(auth);

    const update = await request({
      auth,
      path: '/update-user',
      body: { settings: '{"effects":"soft","theme":"dark"}' },
      cookies
    });
    const session = await request({ auth, path: '/get-session', cookies });

    expect(update.ok).toBe(true);
    expect(readRows({ database, table: 'user' })[0]).toMatchObject({
      settings: '{"effects":"soft"}'
    });
    expect(await session.json()).toMatchObject({ user: { settings: '{"effects":"soft"}' } });
  });

  it('clears the settings once their sync turns off, and leaves them for a wrong value', async () => {
    const { cookies } = await signInWithGitHub(auth);
    const readSettings = () => readRows({ database, table: 'user' })[0].settings;

    expect(readSettings()).toBeNull();

    await request({ auth, path: '/update-user', body: { settings: '{"effects":"off"}' }, cookies });

    for (const wrong of ['soft', '[]', '{', '']) {
      await request({ auth, path: '/update-user', body: { settings: wrong }, cookies });
      expect(readSettings(), wrong).toBe('{"effects":"off"}');
    }

    await request({ auth, path: '/update-user', body: { settings: null }, cookies });

    expect(readSettings()).toBeNull();
  });

  it('signs out by deleting the session', async () => {
    const { cookies } = await signInWithGitHub(auth);

    const signOut = await request({ auth, path: '/sign-out', body: {}, cookies });

    expect(signOut.ok).toBe(true);
    expect(readRows({ database, table: 'session' })).toHaveLength(0);
    expect(readRows({ database, table: 'user' })).toHaveLength(1);
  });

  it('deletes the account and all its rows at once, however old the session', async () => {
    const { cookies } = await signInWithGitHub(auth);
    database.exec(`UPDATE "session" SET "createdAt" = '2020-01-01T00:00:00.000Z'`);

    const deletion = await request({ auth, path: '/delete-user', body: {}, cookies });

    expect(deletion.ok).toBe(true);
    for (const table of ['user', 'session', 'account']) {
      expect(readRows({ database, table }), table).toHaveLength(0);
    }
  });

  it('sends a refused sign-in back to the screen of origin with the error', async () => {
    const { url, start } = await (async () => {
      const response = await request({
        auth,
        path: '/sign-in/social',
        body: { provider: 'github', callbackURL: '/', errorCallbackURL: '/?connexion=github' }
      });
      const body = (await response.clone().json()) as { url: string };

      return { url: body.url, start: response };
    })();
    const state = new URL(url).searchParams.get('state');

    const callback = await request({
      auth,
      path: `/callback/github?error=access_denied&state=${state}`,
      cookies: readCookies(start)
    });

    expect(callback.status).toBe(302);
    expect(callback.headers.get('Location')).toMatch(/^\/\?connexion=github&error=access_denied/);
    expect(readRows({ database, table: 'user' })).toHaveLength(0);
  });

  it('refuses a callback without the state of its sign-in', async () => {
    const callback = await request({ auth, path: '/callback/github?code=the-code&state=forged' });

    expect(callback.status).toBe(302);
    expect(callback.headers.get('Location')).toMatch(/error=/);
    expect(readRows({ database, table: 'user' })).toHaveLength(0);
  });
});

describe('readAuthSecrets', () => {
  // The bindings that every Worker has, which the accounts never read.
  const BINDINGS: Pick<Env, 'ASSETS' | 'SESSIONS'> = {
    ASSETS: {} as Fetcher,
    SESSIONS: {} as Env['SESSIONS']
  };

  it('reads the secret and the services whose id and secret are both set', () => {
    const env: Env = {
      ...BINDINGS,
      BETTER_AUTH_SECRET: SECRET,
      GITHUB_CLIENT_ID: GITHUB.clientId,
      GITHUB_CLIENT_SECRET: GITHUB.clientSecret,
      GOOGLE_CLIENT_ID: GOOGLE.clientId
    };

    expect(readAuthSecrets(env)).toEqual({ secret: SECRET, providers: { github: GITHUB } });
  });

  it('reads both services', () => {
    const env: Env = {
      ...BINDINGS,
      BETTER_AUTH_SECRET: SECRET,
      GITHUB_CLIENT_ID: GITHUB.clientId,
      GITHUB_CLIENT_SECRET: GITHUB.clientSecret,
      GOOGLE_CLIENT_ID: GOOGLE.clientId,
      GOOGLE_CLIENT_SECRET: GOOGLE.clientSecret
    };

    expect(readAuthSecrets(env)?.providers).toEqual({ github: GITHUB, google: GOOGLE });
  });

  it('gives no service when their bindings are empty', () => {
    const env: Env = {
      ...BINDINGS,
      BETTER_AUTH_SECRET: SECRET,
      GITHUB_CLIENT_ID: '',
      GITHUB_CLIENT_SECRET: ''
    };

    expect(readAuthSecrets(env)).toEqual({ secret: SECRET, providers: {} });
  });

  it('turns the accounts off without the secret of Better Auth', () => {
    expect(readAuthSecrets(BINDINGS)).toBeNull();
    expect(readAuthSecrets({ ...BINDINGS, BETTER_AUTH_SECRET: '' })).toBeNull();
  });
});

describe('readUserId', () => {
  it('reads the user of the session cookie that the sign-in set', async () => {
    const { cookies } = await signInWithGitHub(auth);
    const [user] = readRows({ database, table: 'user' });

    expect(await readUserId({ auth, headers: new Headers({ Cookie: cookies.join('; ') }) })).toBe(
      user.id
    );
  });

  it.each([
    ['no cookie', ''],
    ['a cookie that was never signed', '__Secure-better-auth.session_token=forged'],
    ['another cookie', 'theme=dark']
  ])('gives null with %s', async (_case, cookie) => {
    expect(await readUserId({ auth, headers: new Headers({ Cookie: cookie }) })).toBeNull();
  });

  it('gives null once the user signed out', async () => {
    const { cookies } = await signInWithGitHub(auth);
    const headers = new Headers({ Cookie: cookies.join('; '), Origin: SITE });

    await auth.api.signOut({ headers });

    expect(await readUserId({ auth, headers })).toBeNull();
  });
});
