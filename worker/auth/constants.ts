import { MAX_NAME_LENGTH } from '../../src/features/session/constants';

/**
 * Where the routes of Better Auth answer: `/api/auth/sign-in/social`, `/api/auth/callback/google`,
 * `/api/auth/get-session`… The callback URLs registered with Google and GitHub follow it
 * (docs/deployment.md, « Accounts »).
 */
export const AUTH_BASE_PATH = '/api/auth';

/**
 * The sign-in services that the sign-in dialog offers (decision 0017): Facebook was dropped for
 * good (#258), and the e-mail link waits for a way to send e-mail (Q3 of `REPONSES.md`).
 */
export const SOCIAL_PROVIDER_IDS = ['google', 'github'] as const;

/**
 * The path of the route that receives a user back from Google or GitHub, `/callback/:id` under
 * {@link AUTH_BASE_PATH}, from which a new session learns the service it was opened with.
 */
export const CALLBACK_PATH_PATTERN = /\/callback\/[^/]+$/;

/**
 * The most characters of the first name shown in the shared sessions, which « Mon compte » lets
 * the user change: as many as a session accepts, so that a first name chosen once works
 * everywhere (#310). A first name written before keeps its length until it is changed.
 */
export const DISPLAY_NAME_MAX_LENGTH = MAX_NAME_LENGTH;

/**
 * Fields of the tables of Better Auth that the app never keeps, so that the privacy page says the
 * truth (decision 0017, R13 and Q2 of `REPONSES.md`): the photo of the profile, the IP address and
 * the browser of a session, and the tokens of Google and GitHub, used once at sign-in to read the
 * name and the e-mail address. Their columns exist, since Better Auth reads them, but
 * `migrations/0001_accounts.sql` forbids any value in them, and the hooks of `createAuth` drop
 * them before each write.
 */
export const DISCARDED_FIELDS = {
  user: ['image'],
  session: ['ipAddress', 'userAgent'],
  account: [
    'accessToken',
    'refreshToken',
    'idToken',
    'accessTokenExpiresAt',
    'refreshTokenExpiresAt',
    'scope',
    'password'
  ]
} as const;

/**
 * Age, in seconds, from which Better Auth asks a session to sign in again before an account is
 * deleted: 0 turns the check off, since « Supprimer définitivement » is already confirmed by
 * typing « SUPPRIMER », and the app has no screen to sign in again before a deletion.
 */
export const SESSION_FRESH_AGE_S = 0;
