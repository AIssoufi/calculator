import type { CalculatorSession } from './session/CalculatorSession';

/**
 * The bindings of the Worker, as `wrangler.jsonc` declares them, and its secrets (docs/deployment.md,
 * « Accounts »). The database and the secrets are optional: a Worker Preview without them, or the
 * local Worker before `.dev.vars` is written, serves the app signed out, and answers the routes of
 * the accounts with a 503.
 */
export interface Env {
  /** The static assets: the files of `build/`, with the 404 page of a path that matches none. */
  ASSETS: Fetcher;
  /** The shared sessions, one Durable Object for each, named by its identifier (decision 0016). */
  SESSIONS: DurableObjectNamespace<CalculatorSession>;
  /**
   * The D1 database of the accounts: `calculator` in production, `calculator-preview` for the
   * previews.
   */
  DB?: D1Database;
  /** The secret that signs the cookies of Better Auth and encrypts its state. */
  BETTER_AUTH_SECRET?: string;
  /** The id of the OAuth client of Google. */
  GOOGLE_CLIENT_ID?: string;
  /** The secret of the OAuth client of Google. */
  GOOGLE_CLIENT_SECRET?: string;
  /** The id of the OAuth app of GitHub: « Calculatrice », or « Calculatrice (aperçu) » for previews. */
  GITHUB_CLIENT_ID?: string;
  /** The secret of the OAuth app of GitHub. */
  GITHUB_CLIENT_SECRET?: string;
}
